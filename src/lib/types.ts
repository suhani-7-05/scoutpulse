import { z } from "zod";

export const PricingTierSchema = z.object({
  name: z.string(),
  monthlyPriceUsd: z.number().nullable(), // null = Custom / Contact sales
  billingUnit: z.string(),
  highlights: z.array(z.string()),
});

export const CompetitorSnapshotSchema = z.object({
  id: z.string(),
  competitorId: z.string(),
  capturedAt: z.string(),
  sourceUrl: z.string(),
  headline: z.string(),
  positioning: z.string(),
  pricingTiers: z.array(PricingTierSchema),
  features: z.array(z.string()),
  changelog: z.array(
    z.object({
      date: z.string(),
      title: z.string(),
      detail: z.string(),
      category: z.enum(["pricing", "feature", "security", "enterprise", "ai"]),
    })
  ),
  rawSummary: z.string(),
  version: z.number().int().positive(),
});

export const CompetitorSchema = z.object({
  id: z.string(),
  name: z.string(),
  domain: z.string(),
  category: z.string(),
  tagline: z.string(),
  pricingUrl: z.string(),
  changelogUrl: z.string(),
  threatLevel: z.enum(["low", "medium", "high", "critical"]),
  baselineSnapshotId: z.string(),
  lastCheckedAt: z.string(),
  notes: z.string(),
});

export const WorkspacePayloadSchema = z.object({
  competitors: z.array(CompetitorSchema).max(30),
  snapshots: z.array(CompetitorSnapshotSchema).max(100),
});

export const ChangeItemSchema = z.object({
  kind: z.enum([
    "price_increase",
    "price_decrease",
    "tier_added",
    "tier_removed",
    "feature_added",
    "feature_removed",
    "positioning_shift",
    "changelog_entry",
  ]),
  severity: z.enum(["low", "medium", "high", "critical"]),
  area: z.string(),
  summary: z.string(),
  before: z.string().nullable(),
  after: z.string().nullable(),
  impactScore: z.number().min(0).max(100),
});

export const DiffReportSchema = z.object({
  competitorId: z.string(),
  competitorName: z.string(),
  comparedAt: z.string(),
  sourceType: z.enum(["live_url", "simulated_drift", "custom_input"]),
  baselineVersion: z.number(),
  overallRiskScore: z.number().min(0).max(100),
  threatLevel: z.enum(["low", "medium", "high", "critical"]),
  changes: z.array(ChangeItemSchema),
  summary: z.string(),
  guardrailFlags: z.array(z.string()),
});

export const ComparisonRowSchema = z.object({
  dimension: z.string(),
  ourPosition: z.string(),
  competitorPosition: z.string(),
  advantage: z.enum(["us", "competitor", "parity"]),
  note: z.string(),
});

export const BriefingReportSchema = z.object({
  id: z.string(),
  createdAt: z.string(),
  title: z.string(),
  competitorId: z.string(),
  competitorName: z.string(),
  threatLevel: z.enum(["low", "medium", "high", "critical"]),
  executiveSummary: z.string(),
  keyChanges: z.array(z.string()),
  comparisonMatrix: z.array(ComparisonRowSchema),
  recommendedActions: z.array(
    z.object({
      action: z.string(),
      owner: z.enum(["Product", "Pricing", "Sales", "Engineering", "Marketing"]),
      priority: z.enum(["P0", "P1", "P2"]),
      rationale: z.string(),
    })
  ),
  sources: z.array(
    z.object({
      label: z.string(),
      url: z.string(),
      type: z.enum(["baseline_snapshot", "live_fetch", "signal_kb", "drift_feed"]),
    })
  ),
  confidence: z.number().min(0).max(1),
});

export const ApprovalRequestSchema = z.object({
  id: z.string(),
  createdAt: z.string(),
  status: z.enum(["pending", "approved", "rejected"]),
  resolvedAt: z.string().nullable(),
  feedback: z.string().nullable(),
  actionType: z.enum(["baseline_update", "digest_alert"]),
  title: z.string(),
  competitorId: z.string(),
  competitorName: z.string(),
  summary: z.string(),
  riskLevel: z.enum(["low", "medium", "high", "critical"]),
  payload: z.record(z.string(), z.unknown()),
  executionResult: z.string().nullable(),
});

export const GuardrailEventSchema = z.object({
  id: z.string(),
  timestamp: z.string(),
  stage: z.enum(["input", "tool_fetch", "tool_output", "ssrf", "step_limit"]),
  severity: z.enum(["info", "warning", "blocked"]),
  rule: z.string(),
  detail: z.string(),
});

export const ToolSpanSchema = z.object({
  id: z.string(),
  toolName: z.string(),
  startedAt: z.string(),
  durationMs: z.number(),
  status: z.enum(["ok", "error", "blocked"]),
  inputPreview: z.string(),
  outputPreview: z.string(),
  source: z.enum(["agent", "mcp_endpoint"]).default("agent"),
});

export const TraceRecordSchema = z.object({
  id: z.string(),
  startedAt: z.string(),
  completedAt: z.string().nullable(),
  status: z.enum(["running", "completed", "error", "stopped", "blocked"]),
  promptPreview: z.string(),
  model: z.string(),
  routingTier: z.enum(["fast", "primary"]),
  totalSteps: z.number(),
  inputTokens: z.number(),
  outputTokens: z.number(),
  totalLatencyMs: z.number(),
  estimatedCostUsd: z.number(),
  toolSpans: z.array(ToolSpanSchema),
  guardrailEvents: z.array(GuardrailEventSchema),
  exportedToLangfuse: z.boolean(),
  errorMessage: z.string().nullable(),
});

export const SignalChunkSchema = z.object({
  id: z.string(),
  competitorId: z.string(),
  title: z.string(),
  category: z.enum(["battlecard", "pricing_history", "customer_win_loss", "product_release", "security"]),
  date: z.string(),
  content: z.string(),
  source: z.string(),
  tags: z.array(z.string()),
});

export type PricingTier = z.infer<typeof PricingTierSchema>;
export type CompetitorSnapshot = z.infer<typeof CompetitorSnapshotSchema>;
export type Competitor = z.infer<typeof CompetitorSchema>;
export type ChangeItem = z.infer<typeof ChangeItemSchema>;
export type DiffReport = z.infer<typeof DiffReportSchema>;
export type ComparisonRow = z.infer<typeof ComparisonRowSchema>;
export type BriefingReport = z.infer<typeof BriefingReportSchema>;
export type ApprovalRequest = z.infer<typeof ApprovalRequestSchema>;
export type GuardrailEvent = z.infer<typeof GuardrailEventSchema>;
export type ToolSpan = z.infer<typeof ToolSpanSchema>;
export type TraceRecord = z.infer<typeof TraceRecordSchema>;
export type SignalChunk = z.infer<typeof SignalChunkSchema>;
