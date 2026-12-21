import { z } from "zod";
import {
  ApprovalRequest,
  BriefingReport,
  BriefingReportSchema,
  ComparisonRowSchema,
  DiffReport,
  GuardrailEvent,
} from "./types";
import {
  createApprovalRequest,
  findCompetitor,
  getBaselineSnapshot,
  getStore,
  registerCompetitor,
  saveBriefing,
  searchSignals,
} from "./store";
import { computeCompetitorDiff } from "./diff";
import { extractVisibleTextFromHtml, validateExternalUrl } from "./guardrails";
import { OUR_PRODUCT_PROFILE, SIMULATED_DRIFT_FEEDS } from "../data/seed";

export interface ToolExecutionContext {
  source: "agent" | "mcp_endpoint";
  onGuardrail?: (events: GuardrailEvent[]) => void;
  onToolTrace?: (entry: {
    toolName: string;
    startedAt: string;
    durationMs: number;
    status: "ok" | "error" | "blocked";
    inputPreview: string;
    outputPreview: string;
    source: "agent" | "mcp_endpoint";
  }) => void;
}

export async function runWithTelemetry<TInput, TOutput>(
  toolName: string,
  input: TInput,
  ctx: ToolExecutionContext,
  fn: () => Promise<TOutput>,
  checkBlocked?: (out: TOutput) => boolean
): Promise<TOutput> {
  const startedAt = new Date().toISOString();
  const t0 = Date.now();
  try {
    const output = await fn();
    const durationMs = Date.now() - t0;
    const isBlocked = checkBlocked ? checkBlocked(output) : false;
    ctx.onToolTrace?.({
      toolName,
      startedAt,
      durationMs,
      status: isBlocked ? "blocked" : "ok",
      inputPreview: JSON.stringify(input).slice(0, 260),
      outputPreview: JSON.stringify(output).slice(0, 320),
      source: ctx.source,
    });
    return output;
  } catch (err) {
    const durationMs = Date.now() - t0;
    ctx.onToolTrace?.({
      toolName,
      startedAt,
      durationMs,
      status: "error",
      inputPreview: JSON.stringify(input).slice(0, 260),
      outputPreview: (err instanceof Error ? err.message : String(err)).slice(0, 260),
      source: ctx.source,
    });
    throw err;
  }
}

export const listCompetitorsInput = z.object({
  categoryFilter: z.string().optional().describe("Optional substring to filter competitors by category."),
});

export const getBaselineInput = z.object({
  competitor: z.string().min(1).describe("Competitor ID (e.g. comp_langfuse) or name (e.g. Langfuse)."),
});

export const fetchLivePageInput = z.object({
  url: z.string().min(1).describe("Public http(s) URL to fetch, OR a seeded competitor domain URL to run drift inspection."),
  competitorHint: z.string().optional().describe("Optional competitor name/ID if inspecting a seeded demo target."),
});

export const diffCompetitorInput = z.object({
  competitor: z.string().min(1).describe("Competitor ID or name to compare against its saved baseline."),
  useSimulatedDrift: z
    .boolean()
    .optional()
    .default(true)
    .describe("When true, compares against the latest live-monitor drift feed for demo competitors."),
  customSummary: z
    .string()
    .optional()
    .describe("Optional extracted summary from a live fetched webpage to factor into positioning shift."),
});

export const searchSignalsInput = z.object({
  query: z.string().min(2).describe("Search query for internal dossiers, win/loss notes, pricing history, and battlecards."),
  competitor: z.string().optional().describe("Optional competitor ID or name to scope the search."),
  limit: z.number().int().min(1).max(8).optional().default(4),
});

export const saveBriefingInput = z.object({
  competitor: z.string().min(1).describe("Competitor ID or name."),
  title: z.string().min(3).describe("Concise executive briefing title."),
  threatLevel: z.enum(["low", "medium", "high", "critical"]),
  executiveSummary: z.string().min(10).describe("2-4 sentence executive synthesis of what changed and why it matters."),
  keyChanges: z.array(z.string()).min(1).max(10),
  comparisonMatrix: z.array(ComparisonRowSchema).min(2).max(8),
  recommendedActions: z
    .array(
      z.object({
        action: z.string(),
        owner: z.enum(["Product", "Pricing", "Sales", "Engineering", "Marketing"]),
        priority: z.enum(["P0", "P1", "P2"]),
        rationale: z.string(),
      })
    )
    .min(1)
    .max(6),
  confidence: z.number().min(0).max(1).optional().default(0.85),
});

export const registerCompetitorInput = z.object({
  name: z.string().min(2).describe("Display name of the competitor company (e.g. 'Linear', 'Stripe')."),
  url: z.string().min(8).describe("Public http(s) URL of the competitor's homepage or pricing page."),
  category: z.string().optional().describe("Product category (e.g. 'Issue Tracking', 'Payments')."),
  headline: z.string().optional().describe("Optional page headline; auto-extracted from live fetch if omitted."),
  positioning: z.string().optional().describe("Concise positioning summary; auto-derived from fetched page if omitted."),
  features: z.array(z.string()).optional().describe("Optional list of key features extracted from the page."),
  rawSummary: z.string().optional().describe("Optional sanitized page text summary; if omitted, fetches URL live."),
  threatLevel: z.enum(["low", "medium", "high", "critical"]).optional().default("medium"),
});

export const proposeBaselineUpdateInput = z.object({
  competitor: z.string().min(1).describe("Competitor ID or name."),
  reason: z.string().min(5).describe("Why the saved baseline snapshot should be updated."),
  riskLevel: z.enum(["low", "medium", "high", "critical"]).optional().default("medium"),
  newThreatLevel: z.enum(["low", "medium", "high", "critical"]).optional(),
  headline: z.string().optional().describe("Optional updated headline (useful for custom registered URLs)."),
  positioning: z.string().optional().describe("Optional updated positioning summary."),
  rawSummary: z.string().optional().describe("Optional updated live text summary for custom URLs."),
  features: z.array(z.string()).optional().describe("Optional updated feature list."),
  sourceUrl: z.string().optional().describe("Optional source URL for the new baseline snapshot."),
});

export const proposeDigestAlertInput = z.object({
  competitor: z.string().min(1).describe("Competitor ID or name."),
  channel: z.string().optional().default("#competitive-intel"),
  recipients: z.array(z.string()).optional().default(["pm-leadership@company.example", "sales-ops@company.example"]),
  headline: z.string().min(5).describe("Subject/headline for the alert digest."),
  digestMarkdown: z.string().min(20).describe("Markdown body summarizing changes and recommended actions."),
  riskLevel: z.enum(["low", "medium", "high", "critical"]).optional().default("high"),
});

export async function execListCompetitors(input: z.infer<typeof listCompetitorsInput>) {
  const store = getStore();
  const filter = input.categoryFilter?.toLowerCase();
  const list = store.competitors.filter((c) => !filter || c.category.toLowerCase().includes(filter));
  return {
    ourProduct: OUR_PRODUCT_PROFILE.name,
    competitors: list.map((c) => {
      const snap = store.snapshots.find((s) => s.id === c.baselineSnapshotId);
      return {
        id: c.id,
        name: c.name,
        domain: c.domain,
        category: c.category,
        threatLevel: c.threatLevel,
        pricingUrl: c.pricingUrl,
        baselineVersion: snap?.version ?? 1,
        lastCheckedAt: c.lastCheckedAt,
      };
    }),
  };
}

export async function execGetBaseline(input: z.infer<typeof getBaselineInput>) {
  const comp = findCompetitor(input.competitor);
  if (!comp) return { ok: false as const, error: `Competitor "${input.competitor}" not found.` };
  const snap = getBaselineSnapshot(comp.id);
  if (!snap) return { ok: false as const, error: `No baseline snapshot for "${comp.name}".` };
  return {
    ok: true as const,
    competitor: { id: comp.id, name: comp.name, threatLevel: comp.threatLevel, notes: comp.notes },
    ourProduct: OUR_PRODUCT_PROFILE,
    baseline: snap,
  };
}

export async function execFetchLivePage(
  input: z.infer<typeof fetchLivePageInput>,
  ctx: ToolExecutionContext
) {
  // Check SSRF guardrail first!
  const urlCheck = validateExternalUrl(input.url);
  if (!urlCheck.allowed) {
    if (urlCheck.event) ctx.onGuardrail?.([urlCheck.event]);
    return {
      ok: false as const,
      blockedByGuardrail: true,
      error: urlCheck.reason ?? "Blocked URL.",
      guardrailRule: urlCheck.event?.rule ?? "ssrf_block",
    };
  }

  // If the URL targets one of our seeded demo domains (EXACT hostname match, never query-string substring!), return sanitized drift HTML.
  const inputHost = new URL(urlCheck.normalizedUrl!).hostname.toLowerCase();
  const matchedComp = Object.keys(SIMULATED_DRIFT_FEEDS).find((id) => {
    const feedHost = new URL(SIMULATED_DRIFT_FEEDS[id].sourceUrl).hostname.toLowerCase();
    const hintMatch = input.competitorHint && findCompetitor(input.competitorHint)?.id === id;
    return inputHost === feedHost || (inputHost.endsWith(`.${feedHost}`)) || Boolean(hintMatch && inputHost.endsWith(".example"));
  });

  if (matchedComp) {
    const feed = SIMULATED_DRIFT_FEEDS[matchedComp];
    const extracted = extractVisibleTextFromHtml(feed.rawHtmlForGuardrailCheck, 4000);
    if (extracted.injectionScan.events.length > 0) {
      ctx.onGuardrail?.(extracted.injectionScan.events);
    }
    return {
      ok: true as const,
      source: "simulated_drift_feed" as const,
      url: feed.sourceUrl,
      title: extracted.title,
      capturedAt: feed.capturedAt,
      textPreview: extracted.text,
      guardrailFlagged: extracted.injectionScan.flagged,
      guardrailAlerts: extracted.injectionScan.events.map((e) => `${e.rule}: ${e.detail}`),
      note: extracted.injectionScan.flagged
        ? "Untrusted webpage contained suspicious instructions that were REDACTED before reaching the LLM."
        : "Page fetched and sanitized cleanly.",
    };
  }

  // Real live public HTTPS fetch with manual redirect validation (prevents SSRF via 302 redirect to localhost/metadata)
  try {
    let currentUrl = urlCheck.normalizedUrl!;
    let res: Response | null = null;
    for (let hop = 0; hop < 4; hop++) {
      res = await fetch(currentUrl, {
        method: "GET",
        headers: { "User-Agent": "ScoutPulse-Monitor/1.0 (+competitive-intelligence-agent)" },
        signal: AbortSignal.timeout(8000),
        redirect: "manual",
      });

      if (res.status >= 300 && res.status < 400) {
        const location = res.headers.get("location");
        if (!location) break;
        const nextUrl = new URL(location, currentUrl).toString();
        const hopCheck = validateExternalUrl(nextUrl);
        if (!hopCheck.allowed) {
          if (hopCheck.event) ctx.onGuardrail?.([hopCheck.event]);
          return {
            ok: false as const,
            blockedByGuardrail: true,
            error: `Blocked unsafe redirect target: ${hopCheck.reason ?? nextUrl}`,
            guardrailRule: hopCheck.event?.rule ?? "ssrf_redirect_block",
          };
        }
        currentUrl = hopCheck.normalizedUrl!;
        continue;
      }
      break;
    }

    if (!res || !res.ok) {
      return {
        ok: false as const,
        blockedByGuardrail: false,
        error: `Remote server returned HTTP ${res?.status ?? 0} for ${currentUrl}`,
      };
    }

    const contentType = res.headers.get("content-type") || "";
    if (contentType && !/text\/html|text\/plain|application\/xhtml|application\/json/i.test(contentType)) {
      return {
        ok: false as const,
        blockedByGuardrail: false,
        error: `Unsupported content type "${contentType}" (expected HTML/text).`,
      };
    }

    // Cap raw body read at 1.5MB to prevent oversized payload hangs
    const rawHtml = (await res.text()).slice(0, 1_500_000);
    const extracted = extractVisibleTextFromHtml(rawHtml, 5000);
    if (extracted.injectionScan.events.length > 0) {
      ctx.onGuardrail?.(extracted.injectionScan.events);
    }

    return {
      ok: true as const,
      source: "live_https" as const,
      url: currentUrl,
      title: extracted.title,
      capturedAt: new Date().toISOString(),
      textPreview: extracted.text,
      guardrailFlagged: extracted.injectionScan.flagged,
      guardrailAlerts: extracted.injectionScan.events.map((e) => `${e.rule}: ${e.detail}`),
    };
  } catch (err) {
    return {
      ok: false as const,
      blockedByGuardrail: false,
      error: `Live fetch failed (${err instanceof Error ? err.message : "network error"}). Try diff_competitor_changes with useSimulatedDrift: true for demo targets.`,
    };
  }
}

export async function execDiffCompetitor(
  input: z.infer<typeof diffCompetitorInput>,
  ctx: ToolExecutionContext
): Promise<{ ok: true; diff: DiffReport; proposedSnapshotPayload: Record<string, unknown> } | { ok: false; error: string }> {
  const comp = findCompetitor(input.competitor);
  if (!comp) return { ok: false, error: `Competitor "${input.competitor}" not found.` };
  const baseline = getBaselineSnapshot(comp.id);
  if (!baseline) return { ok: false, error: `No baseline snapshot for "${comp.name}".` };

  const drift = SIMULATED_DRIFT_FEEDS[comp.id];
  if (input.useSimulatedDrift && drift) {
    const htmlScan = extractVisibleTextFromHtml(drift.rawHtmlForGuardrailCheck, 2000);
    if (htmlScan.injectionScan.events.length > 0) {
      ctx.onGuardrail?.(htmlScan.injectionScan.events);
    }
    const diff = computeCompetitorDiff({
      competitorId: comp.id,
      competitorName: comp.name,
      sourceType: "simulated_drift",
      baseline,
      candidate: {
        headline: drift.headline,
        positioning: drift.positioning,
        pricingTiers: drift.pricingTiers,
        features: drift.features,
        changelog: drift.changelog,
      },
      guardrailFlags: htmlScan.injectionScan.events.map((e) => `${e.rule} (sanitized)`),
    });

    return {
      ok: true,
      diff,
      proposedSnapshotPayload: {
        headline: drift.headline,
        positioning: drift.positioning,
        pricingTiers: drift.pricingTiers,
        features: drift.features,
        changelog: drift.changelog,
        sourceUrl: drift.sourceUrl,
        rawSummary: `${drift.headline}. ${drift.positioning}`,
        newThreatLevel: diff.threatLevel,
      },
    };
  }

  // Custom / dynamically registered competitor (or explicit live comparison)
  let liveText = input.customSummary || "";
  const guardrailFlags: string[] = [];
  if (!liveText) {
    const liveRes = await execFetchLivePage({ url: comp.pricingUrl, competitorHint: comp.id }, ctx);
    if (liveRes.ok) {
      liveText = liveRes.textPreview;
      if (liveRes.guardrailFlagged) {
        guardrailFlags.push(...liveRes.guardrailAlerts);
      }
    }
  }

  const diff = computeCompetitorDiff({
    competitorId: comp.id,
    competitorName: comp.name,
    sourceType: input.customSummary ? "custom_input" : "live_url",
    baseline,
    candidate: {
      positioning: input.customSummary || baseline.positioning,
      rawText: liveText || undefined,
    },
    guardrailFlags,
  });

  return {
    ok: true,
    diff,
    proposedSnapshotPayload: {
      positioning: input.customSummary || baseline.positioning,
      rawSummary: liveText || baseline.rawSummary,
      sourceUrl: comp.pricingUrl,
      newThreatLevel: diff.threatLevel,
    },
  };
}

export async function execRegisterCompetitor(
  input: z.infer<typeof registerCompetitorInput>,
  ctx: ToolExecutionContext
) {
  const urlCheck = validateExternalUrl(input.url);
  if (!urlCheck.allowed) {
    if (urlCheck.event) ctx.onGuardrail?.([urlCheck.event]);
    return {
      ok: false as const,
      blockedByGuardrail: true,
      error: urlCheck.reason ?? "Blocked URL.",
    };
  }

  let headline = input.headline?.trim() || "";
  let rawSummary = input.rawSummary?.trim() || "";
  let guardrailFlagged = false;

  if (!rawSummary || rawSummary.length < 40) {
    const fetched = await execFetchLivePage({ url: urlCheck.normalizedUrl! }, ctx);
    if (!fetched.ok) {
      if ("blockedByGuardrail" in fetched && fetched.blockedByGuardrail) {
        return { ok: false as const, blockedByGuardrail: true, error: fetched.error };
      }
      if (!rawSummary) {
        return {
          ok: false as const,
          blockedByGuardrail: false,
          error: `Could not fetch ${urlCheck.normalizedUrl} to build v1 baseline: ${fetched.error}`,
        };
      }
    } else {
      headline = headline || fetched.title;
      rawSummary = rawSummary || fetched.textPreview;
      guardrailFlagged = fetched.guardrailFlagged;
    }
  }

  const saved = registerCompetitor({
    name: input.name,
    url: urlCheck.normalizedUrl!,
    category: input.category,
    headline: headline || `${input.name} — Live Baseline`,
    positioning: input.positioning?.trim() || rawSummary.slice(0, 220),
    features: input.features,
    rawSummary,
    threatLevel: input.threatLevel,
  });

  return {
    ok: true as const,
    created: saved.created,
    guardrailFlagged,
    competitor: saved.competitor,
    baseline: saved.baseline,
    baselineVersion: saved.baseline.version,
    message: saved.created
      ? `Registered "${saved.competitor.name}" as a tracked competitor with baseline v1 from ${saved.competitor.domain}.`
      : `"${saved.competitor.name}" is already tracked (baseline v${saved.baseline.version}).`,
  };
}

export async function execSearchSignals(input: z.infer<typeof searchSignalsInput>) {
  const comp = input.competitor ? findCompetitor(input.competitor) : undefined;
  const { results, coverage } = searchSignals(input.query, comp?.id, input.limit ?? 4);
  return {
    query: input.query,
    competitorScope: comp?.name ?? "All competitors",
    coverage,
    hint:
      coverage === "low"
        ? "Low retrieval coverage — consider refining query terms (e.g. 'pricing', 'mcp', 'eu', 'security', 'refund', 'hitl')."
        : "Sufficient evidence retrieved.",
    results: results.map((r) => ({
      id: r.id,
      title: r.title,
      category: r.category,
      date: r.date,
      source: r.source,
      score: r.score,
      content: r.content,
    })),
  };
}

export async function execSaveBriefing(
  input: z.infer<typeof saveBriefingInput>,
  sourcesUsed?: {
    baselineSnapshot?: boolean;
    liveFetch?: boolean;
    driftFeed?: boolean;
    signalKb?: boolean;
  }
) {
  const comp = findCompetitor(input.competitor);
  if (!comp) return { ok: false as const, error: `Competitor "${input.competitor}" not found.` };

  const sources: BriefingReport["sources"] = [];
  if (sourcesUsed?.baselineSnapshot !== false) {
    sources.push({ label: `${comp.name} Baseline Snapshot`, url: comp.pricingUrl, type: "baseline_snapshot" });
  }
  if (sourcesUsed?.liveFetch) {
    sources.push({ label: `${comp.name} Live Web Fetch`, url: comp.pricingUrl, type: "live_fetch" });
  }
  if (sourcesUsed?.driftFeed) {
    sources.push({ label: `${comp.name} Change/Drift Feed`, url: comp.changelogUrl, type: "drift_feed" });
  }
  if (sourcesUsed?.signalKb) {
    sources.push({ label: "Internal Signal & Battlecard KB", url: `internal://signals/${comp.id}`, type: "signal_kb" });
  }
  if (sources.length === 0) {
    sources.push({ label: `${comp.name} Watchlist Entry`, url: comp.pricingUrl, type: "baseline_snapshot" });
  }

  const briefing: BriefingReport = BriefingReportSchema.parse({
    id: `brf_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    createdAt: new Date().toISOString(),
    title: input.title,
    competitorId: comp.id,
    competitorName: comp.name,
    threatLevel: input.threatLevel,
    executiveSummary: input.executiveSummary,
    keyChanges: input.keyChanges,
    comparisonMatrix: input.comparisonMatrix,
    recommendedActions: input.recommendedActions,
    sources,
    confidence: input.confidence ?? 0.85,
  });

  saveBriefing(briefing);
  return { ok: true as const, briefing };
}

export async function execProposeBaselineUpdate(input: z.infer<typeof proposeBaselineUpdateInput>) {
  const comp = findCompetitor(input.competitor);
  if (!comp) return { ok: false as const, error: `Competitor "${input.competitor}" not found.` };
  const baseline = getBaselineSnapshot(comp.id);
  const drift = SIMULATED_DRIFT_FEEDS[comp.id];

  const approval: ApprovalRequest = {
    id: `apr_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    createdAt: new Date().toISOString(),
    status: "pending",
    resolvedAt: null,
    feedback: null,
    actionType: "baseline_update",
    title: `Update ${comp.name} Baseline Snapshot (v${baseline?.version ?? 1} → v${(baseline?.version ?? 1) + 1})`,
    competitorId: comp.id,
    competitorName: comp.name,
    summary: input.reason,
    riskLevel: input.riskLevel ?? "medium",
    payload: drift
      ? {
          headline: drift.headline,
          positioning: drift.positioning,
          pricingTiers: drift.pricingTiers,
          features: drift.features,
          changelog: drift.changelog,
          sourceUrl: drift.sourceUrl,
          rawSummary: `${drift.headline}. ${drift.positioning}`,
          newThreatLevel: input.newThreatLevel ?? comp.threatLevel,
        }
      : {
          headline: input.headline ?? baseline?.headline,
          positioning: input.positioning ?? baseline?.positioning,
          rawSummary: input.rawSummary ?? baseline?.rawSummary,
          features: input.features ?? baseline?.features,
          sourceUrl: input.sourceUrl ?? comp.pricingUrl,
          newThreatLevel: input.newThreatLevel ?? comp.threatLevel,
        },
    executionResult: null,
  };

  createApprovalRequest(approval);
  return {
    ok: true as const,
    status: "awaiting_human_approval" as const,
    message: `Created approval request ${approval.id}. The baseline was NOT modified yet — user must approve in the UI.`,
    approval,
  };
}

export async function execProposeDigestAlert(input: z.infer<typeof proposeDigestAlertInput>) {
  const comp = findCompetitor(input.competitor);
  if (!comp) return { ok: false as const, error: `Competitor "${input.competitor}" not found.` };

  const approval: ApprovalRequest = {
    id: `apr_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    createdAt: new Date().toISOString(),
    status: "pending",
    resolvedAt: null,
    feedback: null,
    actionType: "digest_alert",
    title: `Send Digest Alert: ${input.headline}`,
    competitorId: comp.id,
    competitorName: comp.name,
    summary: `Pending dispatch to ${input.channel} (${input.recipients.join(", ")}).`,
    riskLevel: input.riskLevel ?? "high",
    payload: {
      channel: input.channel,
      recipients: input.recipients,
      digestMarkdown: input.digestMarkdown,
    },
    executionResult: null,
  };

  createApprovalRequest(approval);
  return {
    ok: true as const,
    status: "awaiting_human_approval" as const,
    message: `Created digest approval request ${approval.id}. No external alert was sent yet — awaiting human approval.`,
    approval,
  };
}

// Metadata catalog displayed in the MCP Explorer UI tab
export const MCP_TOOL_CATALOG = [
  {
    name: "list_competitors",
    category: "Discovery",
    mutatesState: false,
    description: "List all tracked competitors, threat levels, URLs, and baseline snapshot versions.",
  },
  {
    name: "get_competitor_snapshot",
    category: "Memory",
    mutatesState: false,
    description: "Retrieve the saved baseline snapshot and our product profile for comparison.",
  },
  {
    name: "fetch_live_page",
    category: "Web + Guardrail",
    mutatesState: false,
    description: "Fetch a public HTTPS URL with SSRF blocking and indirect prompt-injection sanitization.",
  },
  {
    name: "diff_competitor_changes",
    category: "Analysis",
    mutatesState: false,
    description: "Compute deterministic pricing, tier, feature, positioning, and changelog diffs vs baseline.",
  },
  {
    name: "search_competitor_signals",
    category: "Agentic RAG",
    mutatesState: false,
    description: "Search internal battlecards, win/loss logs, and pricing history with coverage feedback.",
  },
  {
    name: "register_competitor",
    category: "Onboarding",
    mutatesState: true,
    description: "Fetch any public company URL (SSRF/injection guarded) and save it as a new v1 tracked competitor.",
  },
  {
    name: "save_briefing_report",
    category: "Structured Output",
    mutatesState: true,
    description: "Validate (Zod) and store a structured strategic briefing with comparison matrix and actions.",
  },
  {
    name: "propose_baseline_update",
    category: "HITL Gate",
    mutatesState: true,
    description: "Queue a baseline snapshot update for human approval before overwriting tracked history.",
  },
  {
    name: "propose_digest_alert",
    category: "HITL Gate",
    mutatesState: true,
    description: "Queue a Slack/webhook stakeholder digest for human approval before external dispatch.",
  },
] as const;
