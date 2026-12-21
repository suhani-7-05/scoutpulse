import { GuardrailEvent, ToolSpan, TraceRecord } from "./types";
import { upsertTrace } from "./store";

// Approximate pricing per 1M tokens for Gemini Flash tiers (for transparent cost tracking).
const COST_TABLE_PER_M: Record<string, { input: number; output: number }> = {
  fast: { input: 0.1, output: 0.4 },
  primary: { input: 0.3, output: 2.5 },
};

export function estimateCostUsd(tier: "fast" | "primary", inputTokens: number, outputTokens: number): number {
  const rate = COST_TABLE_PER_M[tier];
  return Number((((inputTokens * rate.input) + (outputTokens * rate.output)) / 1_000_000).toFixed(6));
}

export async function exportTraceToLangfuse(trace: TraceRecord): Promise<boolean> {
  const publicKey = process.env.LANGFUSE_PUBLIC_KEY;
  const secretKey = process.env.LANGFUSE_SECRET_KEY;
  const host = (process.env.LANGFUSE_HOST || "https://cloud.langfuse.com").replace(/\/$/, "");

  if (!publicKey || !secretKey) return false;

  const auth = Buffer.from(`${publicKey}:${secretKey}`).toString("base64");
  const now = new Date().toISOString();

  const batch: Array<Record<string, unknown>> = [
    {
      id: `evt_${trace.id}_trace`,
      type: "trace-create",
      timestamp: now,
      body: {
        id: trace.id,
        name: "scoutpulse-agent-run",
        input: { prompt: trace.promptPreview },
        output: { status: trace.status, steps: trace.totalSteps, error: trace.errorMessage },
        metadata: {
          model: trace.model,
          routingTier: trace.routingTier,
          estimatedCostUsd: trace.estimatedCostUsd,
          guardrailCount: trace.guardrailEvents.length,
        },
        tags: ["scoutpulse", trace.routingTier, trace.status],
      },
    },
    {
      id: `evt_${trace.id}_gen`,
      type: "generation-create",
      timestamp: now,
      body: {
        id: `gen_${trace.id}`,
        traceId: trace.id,
        name: "llm-orchestration",
        model: trace.model,
        startTime: trace.startedAt,
        endTime: trace.completedAt ?? now,
        usage: {
          input: trace.inputTokens,
          output: trace.outputTokens,
          total: trace.inputTokens + trace.outputTokens,
          unit: "TOKENS",
        },
      },
    },
    ...trace.toolSpans.map((span) => ({
      id: `evt_${span.id}`,
      type: "span-create",
      timestamp: now,
      body: {
        id: span.id,
        traceId: trace.id,
        name: `tool:${span.toolName}`,
        startTime: span.startedAt,
        endTime: new Date(new Date(span.startedAt).getTime() + span.durationMs).toISOString(),
        input: span.inputPreview,
        output: span.outputPreview,
        level: span.status === "ok" ? "DEFAULT" : "WARNING",
      },
    })),
  ];

  try {
    const res = await fetch(`${host}/api/public/ingestion`, {
      method: "POST",
      headers: {
        Authorization: `Basic ${auth}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ batch }),
      signal: AbortSignal.timeout(4000),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export class TraceRecorder {
  public trace: TraceRecord;
  private startMs: number;

  constructor(params: { promptPreview: string; model: string; routingTier: "fast" | "primary" }) {
    this.startMs = Date.now();
    this.trace = {
      id: `tr_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      startedAt: new Date().toISOString(),
      completedAt: null,
      status: "running",
      promptPreview: params.promptPreview.slice(0, 180),
      model: params.model,
      routingTier: params.routingTier,
      totalSteps: 0,
      inputTokens: 0,
      outputTokens: 0,
      totalLatencyMs: 0,
      estimatedCostUsd: 0,
      toolSpans: [],
      guardrailEvents: [],
      exportedToLangfuse: false,
      errorMessage: null,
    };
    upsertTrace(this.trace);
  }

  addToolSpan(span: Omit<ToolSpan, "id">): void {
    this.trace.toolSpans.push({
      ...span,
      id: `sp_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    });
    upsertTrace(this.trace);
  }

  addGuardrailEvents(events: GuardrailEvent[]): void {
    if (events.length === 0) return;
    const seen = new Set(this.trace.guardrailEvents.map((e) => `${e.stage}|${e.rule}|${e.detail}`));
    let added = false;
    for (const ev of events) {
      const key = `${ev.stage}|${ev.rule}|${ev.detail}`;
      if (!seen.has(key)) {
        seen.add(key);
        this.trace.guardrailEvents.push(ev);
        added = true;
      }
    }
    if (added) upsertTrace(this.trace);
  }

  async finalize(params: {
    status: TraceRecord["status"];
    totalSteps?: number;
    inputTokens?: number;
    outputTokens?: number;
    errorMessage?: string | null;
  }): Promise<TraceRecord> {
    this.trace.status = params.status;
    this.trace.completedAt = new Date().toISOString();
    this.trace.totalLatencyMs = Date.now() - this.startMs;
    if (typeof params.totalSteps === "number") this.trace.totalSteps = params.totalSteps;
    if (typeof params.inputTokens === "number") this.trace.inputTokens = params.inputTokens;
    if (typeof params.outputTokens === "number") this.trace.outputTokens = params.outputTokens;
    this.trace.estimatedCostUsd = estimateCostUsd(
      this.trace.routingTier,
      this.trace.inputTokens,
      this.trace.outputTokens
    );
    this.trace.errorMessage = params.errorMessage ?? null;
    this.trace.exportedToLangfuse = await exportTraceToLangfuse(this.trace);
    upsertTrace(this.trace);
    return this.trace;
  }
}

export function chooseModelTier(prompt: string): { tier: "fast" | "primary"; modelId: string } {
  const fastModel = process.env.GEMINI_FAST_MODEL || "gemini-3.5-flash-lite";
  const primaryModel = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";

  const simpleLookup =
    prompt.length < 90 &&
    /\b(list|show|what is|which competitors|status|baseline)\b/i.test(prompt) &&
    !/\b(compare|brief|diff|monitor|audit|update|propose|alert|digest|strategy|analyze|analyse)\b/i.test(prompt);

  if (simpleLookup) {
    return { tier: "fast", modelId: fastModel };
  }
  return { tier: "primary", modelId: primaryModel };
}
