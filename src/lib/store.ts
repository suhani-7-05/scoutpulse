import fs from "node:fs";
import path from "node:path";
import {
  ApprovalRequest,
  BriefingReport,
  Competitor,
  CompetitorSnapshot,
  SignalChunk,
  TraceRecord,
} from "./types";
import { validateExternalUrl } from "./guardrails";
import { getConfiguredProviderSummary } from "./llm-providers";
import { INITIAL_COMPETITORS, INITIAL_SIGNALS, INITIAL_SNAPSHOTS } from "../data/seed";

export interface StoreState {
  competitors: Competitor[];
  snapshots: CompetitorSnapshot[];
  signals: SignalChunk[];
  briefings: BriefingReport[];
  approvals: ApprovalRequest[];
  traces: TraceRecord[];
}

const DATA_FILE = path.join(process.env.VERCEL ? "/tmp" : process.cwd(), ".scoutpulse-store.json");

function createInitialState(): StoreState {
  return {
    competitors: structuredClone(INITIAL_COMPETITORS),
    snapshots: structuredClone(INITIAL_SNAPSHOTS),
    signals: structuredClone(INITIAL_SIGNALS),
    briefings: [],
    approvals: [],
    traces: [],
  };
}

const globalForStore = globalThis as unknown as { __scoutPulseStore?: StoreState };

function loadState(): StoreState {
  if (globalForStore.__scoutPulseStore) return globalForStore.__scoutPulseStore;

  try {
    if (fs.existsSync(DATA_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(DATA_FILE, "utf8")) as StoreState;
      if (parsed && Array.isArray(parsed.competitors) && Array.isArray(parsed.snapshots)) {
        globalForStore.__scoutPulseStore = parsed;
        return parsed;
      }
    }
  } catch {
    // Read-only filesystem (e.g. Vercel serverless) — fall back to in-memory seed cleanly.
  }

  const seed = createInitialState();
  globalForStore.__scoutPulseStore = seed;
  return seed;
}

function persistState(state: StoreState): void {
  globalForStore.__scoutPulseStore = state;
  try {
    fs.writeFileSync(DATA_FILE, JSON.stringify(state, null, 2), "utf8");
  } catch {
    // Gracefully ignore on read-only serverless runtimes.
  }
}

export function getStore(): StoreState {
  return loadState();
}

export function resetStore(): StoreState {
  const fresh = createInitialState();
  persistState(fresh);
  return fresh;
}

export function hydrateWorkspace(payload: {
  competitors: Competitor[];
  snapshots: CompetitorSnapshot[];
}): { mergedCompetitors: number; mergedSnapshots: number; skipped: number } {
  const store = loadState();
  const incomingSnapById = new Map(payload.snapshots.map((s) => [s.id, s]));
  const existingSnapById = new Map(store.snapshots.map((s) => [s.id, s]));
  let mergedCompetitors = 0;
  let mergedSnapshots = 0;
  let skipped = 0;

  for (const inc of payload.competitors) {
    // Reject unsafe URLs and competitors missing their baseline snapshot
    if (!validateExternalUrl(inc.pricingUrl).allowed) {
      skipped += 1;
      continue;
    }
    const incBaseline = incomingSnapById.get(inc.baselineSnapshotId);
    if (!incBaseline) {
      skipped += 1;
      continue;
    }

    const existingIdx = store.competitors.findIndex((c) => c.id === inc.id);
    if (existingIdx < 0) {
      store.competitors.push(structuredClone(inc));
      mergedCompetitors += 1;
      if (!existingSnapById.has(incBaseline.id)) {
        store.snapshots.unshift(structuredClone(incBaseline));
        existingSnapById.set(incBaseline.id, incBaseline);
        mergedSnapshots += 1;
      }
    } else {
      const cur = store.competitors[existingIdx];
      const curBaseline = existingSnapById.get(cur.baselineSnapshotId);
      const curVersion = curBaseline?.version ?? 0;
      if (incBaseline.version > curVersion) {
        store.competitors[existingIdx] = structuredClone(inc);
        mergedCompetitors += 1;
        if (!existingSnapById.has(incBaseline.id)) {
          store.snapshots.unshift(structuredClone(incBaseline));
          existingSnapById.set(incBaseline.id, incBaseline);
          mergedSnapshots += 1;
        }
      }
    }
  }

  // Merge any remaining snapshots belonging to known competitors
  const knownCompIds = new Set(store.competitors.map((c) => c.id));
  for (const snap of payload.snapshots) {
    if (knownCompIds.has(snap.competitorId) && !existingSnapById.has(snap.id)) {
      store.snapshots.push(structuredClone(snap));
      existingSnapById.set(snap.id, snap);
      mergedSnapshots += 1;
    }
  }

  persistState(store);
  return { mergedCompetitors, mergedSnapshots, skipped };
}

export function findCompetitor(idOrName: string): Competitor | undefined {
  const store = loadState();
  const q = idOrName.trim().toLowerCase();
  return store.competitors.find(
    (c) => c.id.toLowerCase() === q || c.name.toLowerCase() === q || c.name.toLowerCase().includes(q)
  );
}

export function getBaselineSnapshot(competitorId: string): CompetitorSnapshot | undefined {
  const store = loadState();
  const comp = store.competitors.find((c) => c.id === competitorId);
  if (!comp) return undefined;
  return store.snapshots.find((s) => s.id === comp.baselineSnapshotId);
}

export function registerCompetitor(params: {
  name: string;
  url: string;
  category?: string;
  tagline?: string;
  headline: string;
  positioning: string;
  pricingTiers?: CompetitorSnapshot["pricingTiers"];
  features?: string[];
  rawSummary: string;
  threatLevel?: Competitor["threatLevel"];
}): { created: boolean; competitor: Competitor; baseline: CompetitorSnapshot } {
  const store = loadState();
  const parsed = new URL(params.url);
  const domain = parsed.hostname.replace(/^www\./i, "").toLowerCase();

  const existing = store.competitors.find(
    (c) => c.domain.toLowerCase() === domain || c.name.toLowerCase() === params.name.trim().toLowerCase()
  );
  if (existing) {
    const snap = store.snapshots.find((s) => s.id === existing.baselineSnapshotId)!;
    return { created: false, competitor: existing, baseline: snap };
  }

  const slug = params.name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_|_$/g, "")
    .slice(0, 24) || domain.replace(/[^a-z0-9]+/g, "_").slice(0, 24);
  const id = `comp_${slug}_${Date.now().toString(36).slice(-4)}`;
  const now = new Date().toISOString();
  const snapId = `snap_${slug}_v1_${Date.now().toString(36).slice(-4)}`;

  const baseline: CompetitorSnapshot = {
    id: snapId,
    competitorId: id,
    capturedAt: now,
    sourceUrl: parsed.toString(),
    headline: params.headline,
    positioning: params.positioning,
    pricingTiers: params.pricingTiers ?? [],
    features: params.features ?? [],
    changelog: [
      {
        date: now.slice(0, 10),
        title: "Initial Baseline Captured",
        detail: `Registered live snapshot from ${parsed.toString()}.`,
        category: "feature",
      },
    ],
    rawSummary: params.rawSummary.slice(0, 5000),
    version: 1,
  };

  const competitor: Competitor = {
    id,
    name: params.name.trim(),
    domain,
    category: params.category?.trim() || "Tracked Live Target",
    tagline: params.tagline?.trim() || params.headline.slice(0, 120),
    pricingUrl: parsed.toString(),
    changelogUrl: parsed.toString(),
    threatLevel: params.threatLevel ?? "medium",
    baselineSnapshotId: snapId,
    lastCheckedAt: now,
    notes: `Added dynamically via register_competitor from ${parsed.toString()}.`,
  };

  store.snapshots.unshift(baseline);
  store.competitors.push(competitor);
  persistState(store);

  return { created: true, competitor, baseline };
}

export function removeCompetitor(competitorId: string): { removed: boolean; name?: string } {
  const store = loadState();
  const target = store.competitors.find((c) => c.id === competitorId);
  if (!target) return { removed: false };
  store.competitors = store.competitors.filter((c) => c.id !== competitorId);
  store.snapshots = store.snapshots.filter((s) => s.competitorId !== competitorId);
  persistState(store);
  return { removed: true, name: target.name };
}

export function searchSignals(query: string, competitorId?: string, limit = 5): {
  results: Array<SignalChunk & { score: number }>;
  coverage: "high" | "medium" | "low";
} {
  const store = loadState();
  const tokens = query
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((t) => t.length >= 2);

  const pool = competitorId
    ? store.signals.filter((s) => s.competitorId === competitorId)
    : store.signals;

  const scored = pool
    .map((chunk) => {
      const hay = `${chunk.title} ${chunk.content} ${chunk.tags.join(" ")} ${chunk.category}`.toLowerCase();
      let score = 0;
      for (const tok of tokens) {
        if (chunk.tags.some((t) => t.toLowerCase() === tok)) score += 3;
        else if (hay.includes(tok)) score += 1.5;
      }
      return { ...chunk, score };
    })
    .filter((item) => tokens.length === 0 || item.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);

  const topScore = scored[0]?.score ?? 0;
  const coverage = topScore >= 5 ? "high" : topScore >= 2.5 ? "medium" : "low";

  return { results: scored, coverage };
}

export function saveBriefing(briefing: BriefingReport): BriefingReport {
  const store = loadState();
  store.briefings = [briefing, ...store.briefings.filter((b) => b.id !== briefing.id)].slice(0, 30);
  persistState(store);
  return briefing;
}

export function createApprovalRequest(req: ApprovalRequest): ApprovalRequest {
  const store = loadState();
  store.approvals = [req, ...store.approvals].slice(0, 50);
  persistState(store);
  return req;
}

export async function resolveApprovalRequest(
  approvalId: string,
  decision: "approved" | "rejected",
  feedback?: string,
  fallbackApproval?: ApprovalRequest
): Promise<{
  approval: ApprovalRequest | null;
  updatedCompetitor?: Competitor;
  updatedSnapshot?: CompetitorSnapshot;
  error?: string;
}> {
  const store = loadState();
  let target = store.approvals.find((a) => a.id === approvalId);
  if (!target && fallbackApproval && fallbackApproval.id === approvalId) {
    // Rehydrate safely across stateless Vercel serverless instances after Zod validation.
    target = { ...structuredClone(fallbackApproval), status: "pending", resolvedAt: null, executionResult: null };
    store.approvals.unshift(target);
  }
  if (!target) return { approval: null, error: "Approval request not found." };
  if (target.status !== "pending") {
    return { approval: target, error: `Approval already ${target.status}.` };
  }

  target.status = decision;
  target.resolvedAt = new Date().toISOString();
  target.feedback = feedback?.trim() || null;

  if (decision === "rejected") {
    target.executionResult = "Action rejected by human reviewer. No state was modified.";
    persistState(store);
    return { approval: target };
  }

  let updatedCompetitor: Competitor | undefined;
  let updatedSnapshot: CompetitorSnapshot | undefined;

  // Execute consequential action ONLY after explicit human approval!
  if (target.actionType === "baseline_update") {
    const comp = store.competitors.find((c) => c.id === target.competitorId);
    const prev = comp ? store.snapshots.find((s) => s.id === comp.baselineSnapshotId) : undefined;
    if (!comp || !prev) {
      target.executionResult = "Failed: competitor or previous baseline not found.";
    } else {
      const p = target.payload as {
        headline?: string;
        positioning?: string;
        pricingTiers?: CompetitorSnapshot["pricingTiers"];
        features?: string[];
        changelog?: CompetitorSnapshot["changelog"];
        sourceUrl?: string;
        rawSummary?: string;
        newThreatLevel?: Competitor["threatLevel"];
      };
      const nextVersion = prev.version + 1;
      const newSnap: CompetitorSnapshot = {
        id: `snap_${comp.id}_v${nextVersion}_${Date.now().toString(36)}`,
        competitorId: comp.id,
        capturedAt: new Date().toISOString(),
        sourceUrl: p.sourceUrl || comp.pricingUrl,
        headline: p.headline || prev.headline,
        positioning: p.positioning || prev.positioning,
        pricingTiers: p.pricingTiers || prev.pricingTiers,
        features: p.features || prev.features,
        changelog: p.changelog || prev.changelog,
        rawSummary: p.rawSummary || target.summary,
        version: nextVersion,
      };
      store.snapshots.unshift(newSnap);
      comp.baselineSnapshotId = newSnap.id;
      comp.lastCheckedAt = newSnap.capturedAt;
      if (p.newThreatLevel) comp.threatLevel = p.newThreatLevel;
      updatedCompetitor = { ...comp };
      updatedSnapshot = { ...newSnap };
      target.executionResult = `Baseline updated to v${nextVersion} for ${comp.name} (snapshot ${newSnap.id}).`;
    }
  } else if (target.actionType === "digest_alert") {
    const p = target.payload as {
      channel?: string;
      recipients?: string[];
      webhookUrl?: string;
      digestMarkdown?: string;
    };
    const configuredWebhook = process.env.DIGEST_WEBHOOK_URL;
    const webhookCheck = configuredWebhook ? validateExternalUrl(configuredWebhook) : { allowed: false as const };
    if (configuredWebhook && webhookCheck.allowed) {
      try {
        const res = await fetch(configuredWebhook, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            text: `*ScoutPulse Approved Digest — ${target.competitorName}*\n${target.summary}\n\n${p.digestMarkdown ?? ""}`,
          }),
          signal: AbortSignal.timeout(5000),
        });
        target.executionResult = res.ok
          ? `Dispatched digest to webhook (${res.status}) for channel ${p.channel ?? "#competitive-intel"}.`
          : `Webhook returned HTTP ${res.status}; recorded digest locally in audit log.`;
      } catch {
        target.executionResult = `Webhook unreachable; digest marked sent in sandbox audit log for ${p.channel ?? "#competitive-intel"}.`;
      }
    } else {
      const targetChannel = p.channel || "#competitive-intel";
      target.executionResult = `Sandbox dispatch complete: approved digest published to ${targetChannel} (${(p.recipients ?? ["pm-team@company.example"]).join(", ")}).`;
    }
  }

  persistState(store);
  return { approval: target, updatedCompetitor, updatedSnapshot };
}

export function upsertTrace(trace: TraceRecord): void {
  const store = loadState();
  const idx = store.traces.findIndex((t) => t.id === trace.id);
  if (idx >= 0) {
    store.traces[idx] = trace;
  } else {
    store.traces.unshift(trace);
  }
  store.traces = store.traces.slice(0, 40);
  persistState(store);
}

export function getPublicStateSnapshot() {
  const store = loadState();
  const providers = getConfiguredProviderSummary();
  return {
    competitors: store.competitors,
    snapshots: store.snapshots,
    signals: store.signals,
    briefings: store.briefings,
    approvals: store.approvals,
    traces: store.traces,
    langfuseConfigured: Boolean(process.env.LANGFUSE_PUBLIC_KEY && process.env.LANGFUSE_SECRET_KEY),
    geminiConfigured: providers.llmConfigured,
    providerSummary: providers,
  };
}
