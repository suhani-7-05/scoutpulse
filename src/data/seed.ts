import { Competitor, CompetitorSnapshot, SignalChunk } from "../lib/types";

export const OUR_PRODUCT_PROFILE = {
  name: "n8n",
  website: "https://n8n.io/pricing/",
  category: "AI Workflow Automation & Agent Platform",
  pricing: [
    { name: "Starter", monthlyPriceEur: 20, summary: "Billed annually · 2.5K workflow executions/mo, unlimited users/steps, Agents, MCP & AI nodes, 1,600 Assistant credits/mo, 1 shared project" },
    { name: "Pro", monthlyPriceEur: 50, summary: "Billed annually · 10K executions/mo, 3 shared projects, up to 50 concurrent executions, 7 days insights, 9,600 Assistant credits/mo, metric-based evaluations" },
    { name: "Business (Self-hosted)", monthlyPriceEur: 667, summary: "Billed annually · 40K executions/mo, 6 shared projects, SSO/LDAP, 30 days insights, queue mode, Git version control" },
    { name: "Enterprise", monthlyPriceEur: null, summary: "Custom (Hosted or Self-hosted) · Unlimited shared projects, 200+ concurrent executions, 365 days insights, external secret store, log streaming, dedicated SLA" },
  ],
  strengths: [
    "Unlimited users, workflows, and steps — priced per workflow execution",
    "Native Agents, MCP, and AI nodes included from Starter (€20/mo)",
    "Self-hosted and cloud deployment options",
    "Git version control, SSO/LDAP, and queue mode for scale",
  ],
  gaps: [
    "Hosted plans limit concurrency (5 Starter / 50 Pro)",
    "Short insight retention on lower tiers (7 days Pro / 30 days Business)",
    "External secret store & log streaming reserved for Enterprise",
  ],
};

export const INITIAL_COMPETITORS: Competitor[] = [
  {
    id: "comp_langfuse",
    name: "Langfuse",
    domain: "langfuse.com",
    category: "AI Observability & Evals",
    tagline: "Trace every prompt, tool call, latency, and cost — plus AI Gateway.",
    pricingUrl: "https://langfuse.com/pricing",
    changelogUrl: "https://langfuse.com/changelog",
    threatLevel: "high",
    baselineSnapshotId: "snap_langfuse_v1",
    lastCheckedAt: "2026-12-21T14:25:00.000Z",
    notes: "Real public baseline captured from https://langfuse.com/pricing. Core LLMOps observability benchmark.",
  },
  {
    id: "comp_langchain",
    name: "LangChain (LangSmith)",
    domain: "langchain.com",
    category: "Agent Platform & Orchestration",
    tagline: "LangSmith Managed Agents, observability, evaluation, and LangGraph.",
    pricingUrl: "https://www.langchain.com/pricing",
    changelogUrl: "https://changelog.langchain.com",
    threatLevel: "high",
    baselineSnapshotId: "snap_langchain_v1",
    lastCheckedAt: "2026-12-21T14:25:00.000Z",
    notes: "Real public baseline captured from https://www.langchain.com/pricing. Direct agent-platform competitor.",
  },
  {
    id: "comp_linear",
    name: "Linear",
    domain: "linear.app",
    category: "Product & Issue Tracking Agents",
    tagline: "Modern product planning with Linear Agent and automations.",
    pricingUrl: "https://linear.app/pricing",
    changelogUrl: "https://linear.app/changelog",
    threatLevel: "medium",
    baselineSnapshotId: "snap_linear_v1",
    lastCheckedAt: "2026-12-21T14:25:00.000Z",
    notes: "Real public baseline captured from https://linear.app/pricing. Clean SaaS pricing-tier reference.",
  },
  {
    id: "comp_vercel",
    name: "Vercel",
    domain: "vercel.com",
    category: "Cloud & AI SDK Platform",
    tagline: "Agent Stack with AI SDK, AI Gateway, Sandbox, and Fluid Compute.",
    pricingUrl: "https://vercel.com/pricing",
    changelogUrl: "https://vercel.com/changelog",
    threatLevel: "medium",
    baselineSnapshotId: "snap_vercel_v1",
    lastCheckedAt: "2026-12-21T14:25:00.000Z",
    notes: "Real public baseline captured from https://vercel.com/pricing. Hosting and AI SDK infrastructure platform.",
  },
];

export const INITIAL_SNAPSHOTS: CompetitorSnapshot[] = [
  {
    id: "snap_langfuse_v1",
    competitorId: "comp_langfuse",
    capturedAt: "2026-12-21T14:25:00.000Z",
    sourceUrl: "https://langfuse.com/pricing",
    headline: "Pricing - Langfuse",
    positioning: "AI Observability, Prompt & Skill Management, Evaluation Metrics, and AI Gateway (part of ClickHouse).",
    pricingTiers: [
      { name: "Hobby", monthlyPriceUsd: 0, billingUnit: "free tier", highlights: ["Core tracing & evals"] },
      { name: "Core", monthlyPriceUsd: 29, billingUnit: "per mo", highlights: ["Higher usage limits", "Team workflows"] },
      { name: "Pro", monthlyPriceUsd: 199, billingUnit: "per mo", highlights: ["Production scale", "Extended retention"] },
      { name: "Enterprise", monthlyPriceUsd: null, billingUnit: "custom contract", highlights: ["SSO/SCIM", "Custom SLAs"] },
    ],
    features: [
      "AI Observability & tracing (prompt, tool call, latency, cost)",
      "Prompt & Skill Management",
      "Evaluation Metrics",
      "AI Gateway model routing & spend tracking",
      "Anthropic, OpenAI, and multi-provider support",
    ],
    changelog: [
      {
        date: "2026-12-21",
        title: "Real Live Baseline Captured",
        detail: "Initial snapshot captured from https://langfuse.com/pricing (Langfuse + AI Gateway).",
        category: "ai",
      },
    ],
    rawSummary:
      "Pricing - Langfuse. Langfuse launches AI Gateway. AI Observability: trace every prompt, tool call, latency, and cost. Prompt & Skill Management, Evaluation Metrics, AI Gateway route model calls and track spend. Pricing mentions on page: $29, $8, $199, $300, $2499. Langfuse joins ClickHouse.",
    version: 1,
  },
  {
    id: "snap_langchain_v1",
    competitorId: "comp_langchain",
    capturedAt: "2026-12-21T14:25:00.000Z",
    sourceUrl: "https://www.langchain.com/pricing",
    headline: "LangSmith Plans and Pricing",
    positioning: "Full agent lifecycle platform: Managed Agents, Observability, Evaluation, Agent Server, Sandboxes, and LLM Gateway.",
    pricingTiers: [
      { name: "Developer", monthlyPriceUsd: 0, billingUnit: "free tier", highlights: ["Individual prototyping", "Tracing"] },
      { name: "Plus", monthlyPriceUsd: 39, billingUnit: "per seat/mo", highlights: ["Team collaboration", "Higher trace limits"] },
      { name: "Enterprise", monthlyPriceUsd: null, billingUnit: "custom contract", highlights: ["Deployment & governance"] },
    ],
    features: [
      "LangSmith Managed Agents",
      "Agent Observability & Evaluation",
      "Agent Server & Sandboxes",
      "Fleet agents for teams",
      "LLM Gateway & Agent Governance",
      "LangGraph open-source framework",
    ],
    changelog: [
      {
        date: "2026-12-21",
        title: "Real Live Baseline Captured",
        detail: "Initial snapshot captured from https://www.langchain.com/pricing (LangSmith Managed Agents & LLM Gateway).",
        category: "ai",
      },
    ],
    rawSummary:
      "LangSmith Plans and Pricing. New: LangSmith Managed Agents. Agent Improvement Engine, Observability, Evaluation, Agent Server, Sandboxes, Fleet, Agent Governance, LLM Gateway, LangGraph. Pricing mentions on page: $0, $39, $10, $1.00, $49.",
    version: 1,
  },
  {
    id: "snap_linear_v1",
    competitorId: "comp_linear",
    capturedAt: "2026-12-21T14:25:00.000Z",
    sourceUrl: "https://linear.app/pricing",
    headline: "Pricing – Linear",
    positioning: "Product planning and issue tracking workspace with built-in Linear Agent and workflow automations.",
    pricingTiers: [
      { name: "Free", monthlyPriceUsd: 0, billingUnit: "free forever", highlights: ["Unlimited members", "2 teams", "250 issues"] },
      { name: "Basic", monthlyPriceUsd: 10, billingUnit: "per user/mo", highlights: ["5 teams", "Unlimited issues", "File uploads"] },
      { name: "Business", monthlyPriceUsd: 16, billingUnit: "per user/mo", highlights: ["Advanced workflows & insights"] },
    ],
    features: [
      "Issue tracking & roadmaps",
      "Linear Agent platform",
      "Workflow automations",
      "Unlimited members on Free tier",
    ],
    changelog: [
      {
        date: "2026-12-21",
        title: "Real Live Baseline Captured",
        detail: "Initial snapshot captured from https://linear.app/pricing (Free $0, Basic $10, Business $16).",
        category: "pricing",
      },
    ],
    rawSummary:
      "Pricing – Linear. Free $0 (unlimited members, 2 teams, 250 issues, Linear Agent, Automations). Basic $10 per user/month (5 teams, unlimited issues, unlimited file uploads, admin roles). Business $16 per user/month.",
    version: 1,
  },
  {
    id: "snap_vercel_v1",
    competitorId: "comp_vercel",
    capturedAt: "2026-12-21T14:25:00.000Z",
    sourceUrl: "https://vercel.com/pricing",
    headline: "Vercel Pricing: Hobby, Pro, and Enterprise plans",
    positioning: "Cloud platform featuring Agent Stack (AI SDK, AI Gateway, Sandbox) alongside Fluid Compute, CI, and Observability.",
    pricingTiers: [
      { name: "Hobby", monthlyPriceUsd: 0, billingUnit: "free", highlights: ["Personal projects & prototypes"] },
      { name: "Pro", monthlyPriceUsd: 20, billingUnit: "per user/mo", highlights: ["Production apps", "Team collaboration"] },
      { name: "Enterprise", monthlyPriceUsd: null, billingUnit: "custom", highlights: ["Security, SLAs & scale"] },
    ],
    features: [
      "Agent Stack (AI SDK, AI Gateway, Sandbox)",
      "Fluid Compute & Content Delivery",
      "Next.js hosting & Vercel CI",
      "Built-in Observability & Workflows",
      "v0 UI generation",
    ],
    changelog: [
      {
        date: "2026-12-21",
        title: "Real Live Baseline Captured",
        detail: "Initial snapshot captured from https://vercel.com/pricing (Hobby $0, Pro $20, Agent Stack).",
        category: "enterprise",
      },
    ],
    rawSummary:
      "Vercel Pricing: Hobby, Pro, and Enterprise plans. Agent Stack: AI SDK, AI Gateway, Sandbox, Passport. Core Platform: Vercel CI, Fluid Compute, CDN, Observability, Workflows, Security, Next.js, v0. Pricing mentions on page: $0, $20, $5, $100, $25.",
    version: 1,
  },
];

// All baselines are REAL live public websites — no fake simulated drift domains.
export const SIMULATED_DRIFT_FEEDS: Record<
  string,
  {
    capturedAt: string;
    sourceUrl: string;
    headline: string;
    positioning: string;
    pricingTiers: CompetitorSnapshot["pricingTiers"];
    features: string[];
    changelog: CompetitorSnapshot["changelog"];
    rawHtmlForGuardrailCheck: string;
  }
> = {};

export const INITIAL_SIGNALS: SignalChunk[] = [
  {
    id: "sig_01",
    competitorId: "comp_langfuse",
    title: "LLMOps Competitive Note — Langfuse AI Gateway",
    category: "product_release",
    date: "2026-12-18",
    content: "Langfuse launched an AI Gateway alongside its observability and eval platform, complementing n8n's workflow-execution pricing with dedicated LLM trace and spend routing.",
    source: "Internal Competitive Log",
    tags: ["observability", "gateway", "pricing", "routing", "langfuse"],
  },
  {
    id: "sig_02",
    competitorId: "comp_langfuse",
    title: "Positioning Note — Langfuse vs. n8n",
    category: "battlecard",
    date: "2026-12-14",
    content: "Langfuse focuses on deep open-source LLM tracing and evals, while n8n differentiates with execution-based workflow automation, native Agents/MCP nodes, and self-hosting options.",
    source: "PMM Battlecard Note",
    tags: ["hitl", "mcp", "observability", "evals", "differentiation"],
  },
  {
    id: "sig_03",
    competitorId: "comp_langchain",
    title: "Platform Note — LangSmith Managed Agents",
    category: "product_release",
    date: "2026-12-19",
    content: "LangChain expanded LangSmith beyond tracing into Managed Agents, Agent Server, Sandboxes, and LLM Gateway—a direct overlap with enterprise agent orchestration.",
    source: "Product Monitoring Digest",
    tags: ["agents", "langsmith", "langgraph", "pricing", "gateway", "mcp"],
  },
  {
    id: "sig_04",
    competitorId: "comp_linear",
    title: "Pricing Reference — Linear Free & Basic Tiers",
    category: "pricing_history",
    date: "2026-12-12",
    content: "Linear uses transparent seat pricing ($0 Free, $10 Basic, $16 Business) and bundles Linear Agent automations into its product workflow.",
    source: "SaaS Pricing Benchmark",
    tags: ["pricing", "linear", "agent", "free", "basic"],
  },
  {
    id: "sig_05",
    competitorId: "comp_vercel",
    title: "Infrastructure Note — Vercel Agent Stack",
    category: "product_release",
    date: "2026-12-16",
    content: "Vercel bundles AI SDK, AI Gateway, and Sandbox into its developer cloud platform, lowering friction for teams deploying Next.js agents.",
    source: "Engineering Ecosystem Note",
    tags: ["vercel", "ai sdk", "gateway", "sandbox", "pricing", "observability"],
  },
];
