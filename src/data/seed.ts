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
    capturedAt: "2026-12-21T15:01:05.631Z",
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
      "Pricing - Langfuse Langfuse launches AI Gateway → Learn more 🦌🛷 Hiring remotely Hiring Product Overview AI Observability Prompt & Skill Management Evaluation Metrics AI Gateway llm-call AI Observability Trace every prompt, tool call, latency, and cost. Learn more Anthropic OpenAI and more AI Gateway New Route model calls, control access, and track spend. Learn more Resources Academy Workshop Blog Changelog Roadmap Example Project Walkthroughs Support langfuse ClickHouse Langfuse joins ClickHouse Our goal continues to be building the best AI engineering platform Read story Solutions Use cases Chat agents Coding agents Workflow automation Industries Financial Services Healthcare and life sciences Customers Docs Changelog Pricing Launch App L Get Demo G Community Stats GitHub Stars 38.9k Community Q&A threads 1.9k Roadmap threads 1.8k Latest OSS release 4 days ago Changelog View All Govern and trace MCP servers in the AI Gateway today Create your own facets in Topics 4 days ago Set request rate limits in the AI Gateway 5 days ago Self Hosting Guides Docker Compose Kubernetes (Helm) Terraform ( AWS , GCP , Azure ) Blog Posts View All What can a self-evolving agent learn from Langfuse traces? 6 days ago How to evaluate agent traces 13 days ago When agents write the code, component APIs matter more 2 weeks ago Pricing Get started on the Hobby plan for free. No credit card required. Langfuse Cloud (we host) Self-hosted (you host) Hobby Get started, no credit card required. Great for hobby projects and POCs. Free Sign up Trusted by: All platform features (with limits) 50k units / month included 30 days data access 2 users Community support via GitHub Unlimited Users Core For production projects. Longer data access and unlimited users. $29 / month Sign up Discounts: Startups, EDU Trusted by: Everything in Hobby 100k units / month included, additional: $8/100k units. Lower with volume ( pricing calculator ) 90 days data access Unlimited users In-app support Unlimited Users Pro For scaling projects. Unlimited history, high rate limits, all features. $199 / month Sign up Discounts: Startups, EDU Trusted by: Everything in Core 100k units / month included, additional: $8/100k units. Lower with volume ( pricing calculator ) 3 years data access Data retention management Unlimited annotation queues High rate limits SOC2 & ISO27001 reports, HIPAA-ready region Prioritized in-app support + optional Teams Add-on $300/mo Enterprise SSO (e.g. Okta) SSO enforcement Fine-grained RBAC Support via Dedicated Slack / MS Teams Channel Enterprise For large scale teams. Enterprise-grade support and security. $2499 / month Talk to sales Enterprise FAQ Trusted by: Everything in Pro + Teams 100k units / month included, additional: $8/100k units. Lower with volume ( pricing calculator ) Audit Logs SCIM API Custom rate limits Uptime SLA Support SLA Named lead support engineer Yearly commitment Optional Available on any paid plan (Core, Pro, or Enterprise) starting from a minimum contract value. Talk to sales Custom volume pricing Billing via AWS Marketplace Billing via invoice Vendor onboarding Feature comparison Hobby Get started, no credit card required. Great for hobby projects and POCs. LLM Application & Agent Tracing Traces and Graphs (Agents) Session Tracking (Chats/Threads) User Tracking Token and Cost Tracking Native Frameworks Integrations SDKs (Python, JavaScript) OpenTelemetry (Java, Go, custom) Proxy-based Logging (via Langfuse AI Gateway, LiteLLM, etc.) Custom via API Included usage 50k units Additional usage Custom volume pricing Multi-modal Free while in beta External media storage (S3) Access to historical data 30 days Ingestion throughput 1,000 requests / min Langfuse AI Halo (in-app agent) Halo usage limits Low MCP CLI Prompt Management Prompt Versioning Prompt Fetching Unlimited Prompt Release Management Prompt Composability Prompt Caching (server and client) Playground Prompt Experiments Webhooks & Slack Protected Deployment Labels Evaluation (online and offline) Datasets Experiments via SDK Experiments via UI Evaluation Scores (custom) User Feedback Tracking External Evaluation Pipelines LLM-as-judge evaluators Human Annotation Human Annotation Queues 1 queue Metrics Custom Dashboards Alerts 2 alerts Collaboration Projects Unlimited Users 2 AI Gateway AI Gateway Group Budgets, Group Policies, Group Rate Limits, and Group Guardrail Targets API Extensive Public API Rate limit (General API) 30 requests / min Rate limit (Datasets API) 100 requests / min Rate limit (Metrics API v2) 100 requests / day Rate limit (Observations API v2) 30 requests / min Rate limit (Legacy Metrics API) 100 requests / day SLA Exports Batch Export via UI PostHog Integration Mixpanel Integration Scheduled Batch Export to Blob Storage Support Ask AI Community (GitHub) In-app support Private Slack / MS Teams channel Named Lead Support Engineer Onboarding support Architecture reviews Response time SLO (Severity 1) Best effort Support SLA Security Data ",
    version: 1,
  },
  {
    id: "snap_langchain_v1",
    competitorId: "comp_langchain",
    capturedAt: "2026-12-21T15:01:05.631Z",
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
      "LangSmith Plans and Pricing New: LangSmith Managed Agents. The simplest way to build and deploy persistent agents. New users can build for free through 12/31. | Learn more ↗ Products LangSmith Platform Agent Improvement Engine Improve agents autonomously Observability See exactly what your agents are doing Evaluation Score and improve agent performance Agent Runtime Managed Agents Build and deploy persistent agents Agent Server Ship and scale agents in production Sandboxes Run agent-generated code safely Fleet Agents for the whole company Agent Governance LLM Gateway Control agent model calls Open Source Agent Frameworks deepagents Build long-running agents for complex tasks langgraph Build agents with low-level control langchain Quick start agents with any model provider Resources Learn Academy Free courses on building agents Certification Become a certified agent engineer Blog Product news and deep dives Documentation Guides and API references Library Guides, reports, and ebooks Max Agency Podcast on building agents Webinars Live and recorded expert sessions YouTube Video tutorials and walkthroughs Interrupt On-Demand Recorded sessions from Interrupt events Connect Community Connect with other agent builders Meetups Local, community-led gatherings Events Find events online and near you Roundtable: Scaling Agents in Healthcare & Life Sciences Jan 20 · Virtual LangSmith Hands-on Labs Jan 13 · Virtual Work with us Professional Services Expert guidance for building and scaling agents Partner Overview Explore our partner ecosystem Docs Customers Pricing Try LangSmith Get a demo Try LangSmith Get a demo Pricing Plans for teams of any size Get access to each LangSmith service - pay for what you use. Developer For solo users getting started. $0 / seat per month then pay as you go Start for free Up to 5k base traces / mo, then pay-as-you-go Community support 1 seat Free for new users until 12/31 Plus For teams building and deploying agents. $39 / seat per month then pay as you go Sign up Up to 10k base traces / mo, then pay-as-you-go Access to Agent Server, Engine, and more Add unlimited seats Enterprise For teams with advanced hosting, security, and support needs. Custom pricing then pay as you go Contact sales Self-hosted and hybrid deployment options Custom SSO, ABAC, and RBAC Support SLA Custom seats and workspaces Small team just getting started? We offer discounted rates and credits for VC-backed startups. Get up to $10,000 in credits. LangSmith for Startups LangSmith Usage Calculator Estimate your monthly usage Tell us about your agent. Pay-as-you-go. LSU LangChain Standard Units. $1.00 / LSU Your agent stack Monthly total LSU 0 $49 / mo Estimate only. Actual LSU consumption varies with the work your agents perform. Ready to start with LangSmith? Start building with LangSmith, talk with our team, or share this estimate with the people you work with. Copy Estimate Link Contact Sales Get Started Features Developer $0 / seat Plus $39 / seat Enterprise Custom pricing Pricing Pricing and list details per metric by plan. Use the usage calculator above to estimate your monthly bill. Users Maximum of 1 seat (free) Add unlimited seats $39 per seat/month Custom Trace volume (Observability & Evaluation) 5k base traces / mo included Pay as you go thereafter ⓘ 10k base traces / mo included Pay as you go thereafter ⓘ Custom Max trace ingestion and trace size See hourly trace ingestion and trace event limits here . See hourly trace ingestion and trace event limits here . Custom Agent Server N/A 1 Small Agent Server included on serverless hosting at no charge. Additional Agent Servers are billed based on resource usage. Choose serverless or dedicated hosting, with Small, Medium, and Large sizes available. Specs by size can be found here . Metering rates as follows: Runtime Compute · 0.0675 LSU / vCPU-hr Runtime Memory · 0.0090 LSU / GiB-hr Database Compute · 0.177 LSU / vCPU-hr Database Memory · 0.025 LSU / GiB-hr Custom Fleet Metered in LSUs. Includes 7 LSU Metered in LSUs. Includes 37 LSU Custom Engine Metered in LSUs Metered in LSUs ⓘ Custom Sandboxes Includes 8 LSU Limited to 10 Sandboxes. Compute · 0.0576 LSU / vCPU-hr Memory · 0.01845 LSU / GiB-hr Storage · 0.000123 LSU / GiB-hr All rates billed per second. Includes 8 LSU of Sandbox usage / mo for free. Custom LLM Gateway Pay-as-you-go model usage via Gateway Credits. ⓘ LLM Gateway controls included. ⓘ Pay-as-you-go model usage via Gateway Credits. ⓘ Custom Request access to data protection controls here . Tuned Evaluators N/A Pay-as-you-go usage. Perceived Error · 0.015 LSU / Evaluation Run Custom ⓘ LangSmith Observability & Evaluation Debug, monitor, and improve your AI applications with tracing and evals Tracing Monitoring Insights Online and offline evals Dataset collection Annotation queue (human feedback) Prompt Hub and Playground Bulk data export Unlimited agents Tuned Evaluators LangSmith Agent Server Deploy and manage long-running agents with our purpose-bui",
    version: 1,
  },
  {
    id: "snap_linear_v1",
    competitorId: "comp_linear",
    capturedAt: "2026-12-21T15:01:05.631Z",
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
      "Pricing – Linear Skip to content → Product Resources Customers Pricing Now Contact Docs Open app Log in Sign up Pricing Free $0 Free for everyone Unlimited members 2 teams 250 issues Agent platform Linear Agent Automations Get started Get started Basic $10 per user/month :host{display:inline-block;direction:ltr;white-space:nowrap;line-height:var(--number-flow-char-height, 1em) !important}span{display:inline-block}:host([data-will-change]) span{will-change:transform}.number,.digit{padding:calc(var(--number-flow-mask-height, 0.25em) / 2) 0}.symbol{white-space:pre} $ 1 0 per user/month $10 per user/month Billed yearly All Free features + 5 teams Unlimited issues Unlimited file uploads Admin roles Get started Get started Business $16 per user/month :host{display:inline-block;direction:ltr;white-space:nowrap;line-height:var(--number-flow-char-height, 1em) !important}span{display:inline-block}:host([data-will-change]) span{will-change:transform}.number,.digit{padding:calc(var(--number-flow-mask-height, 0.25em) / 2) 0}.symbol{white-space:pre} $ 1 6 per user/month $16 per user/month Billed yearly All Basic features + Unlimited teams Private teams and guests Triage Intelligence Code Intelligence Linear Insights Linear Asks Zendesk and Intercom integrations Get started Get started Contact sales Enterprise Custom Annual billing only All Business features + Invoice/PO billing SAML and SCIM Granular admin controls Enterprise-grade security Advanced org modeling Migration & onboarding support Priority support Account management Contact sales Trusted by more than 50,000 companies Customer stories → Features Free Basic Business Enterprise Free Members Unlimited Unlimited Unlimited Unlimited File upload 10MB Unlimited Unlimited Unlimited Issues 250 issues Unlimited Unlimited Unlimited Teams 2 teams 5 teams Unlimited Unlimited Core Issues, projects, cycles, initiatives Included Included Included Included Documents Included Included Included Included Customer requests Included Included Included Included API and webhook access Included Included Included Included API rate limits Standard limits Standard limits 2× standard 5× standard Import and export Included Included Included Included Triage Included Included Included Included Pulse Included Included Included Included Issue sync Included Included Included Included Issue SLAs Not included Not included Included Included Triage responsibility Not included Not included Included Included Triage rules Not included Not included Included Included Releases Not included Not included 15 pipelines Unlimited Sub-initiatives Not included Not included Not included Included Code Workbench Included Included Included Included Cloud coding agent Usage-based Usage-based Usage-based Usage-based BYOK Usage-based Usage-based Usage-based Usage-based Code intelligence Not included Not included Included Included Reviews Review queue Included Included Included Included Guided reviews Not included Included Included Included Review agent Usage-based Usage-based Usage-based Usage-based AI and agent workflows Agent platform Included Included Included Included MCP access Included Included Included Included Linear Agent Included Included Included Included Automations Usage-based Usage-based Usage-based Usage-based Triage Intelligence Not included Not included Included Included Integrations Integrations Included Included Included Included Microsoft Teams integration Included Included Included Multiple tenants Support integrations Not included Not included Included Included Salesforce integration Add-on Not included Not included Not included Included Team management Sub-teams Not included Not included 1 level 5 levels Private teams Not included Not included Included Included Guest accounts Not included Not included Included Included Analytics & Reporting Progress reports Included Included Included Included Insights Not included Not included Included Included Dashboards Not included Not included Not included Included Linear Asks Slack intake Not included Not included Included Included Email intake Not included Not included Included Included Web forms Not included Not included Not included Included Multiple Slack workspaces Not included Not included Not included Included Private Slack channels Not included Not included Not included Included Per-channel configurations Not included Not included Not included Included Security SSO Google Google Google Google + SAML Admin roles Included Included Included Included Third-party app management Not included Included Included Included Team owners Not included Not included Included Included Advanced authentication Not included Not included Included Included SCIM provisioning Not included Not included Not included Included IP restrictions Not included Not included Not included Included Domain claiming Not included Not included Not included Included Audit log Not included Not included Not included Included HIPAA compliance Not included Not included Not included Included Suppo",
    version: 1,
  },
  {
    id: "snap_vercel_v1",
    competitorId: "comp_vercel",
    capturedAt: "2026-12-21T15:01:05.631Z",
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
      "Vercel Pricing: Hobby, Pro, and Enterprise plans Skip to content Copy Wordmark Copy Logo Download Brand Assets Brand Guidelines Products Agent Stack AI SDK AI Gateway Sandbox Passport Connect eve Core Platform Build and deploy Vercel CI Fluid Compute Content Delivery Observability Workflows Security Tools Next.js Vercel Agent Vercel Plugin Open Source Domains ↗ v0 ↗ Resources Learn Docs About Blog Changelog Knowledge Base Build AI Apps Web Apps Marketing Sites Platforms Commerce Explore Customers Marketplace Partner Finder AWS Community ↗ Enterprise Pricing Get a Demo Log In Sign Up Ask AI Dashboard Products Agent Stack AI SDK AI Gateway Sandbox Passport Connect eve Core Platform Build and deploy Vercel CI Fluid Compute Content Delivery Observability Workflows Security Tools Next.js Vercel Agent Vercel Plugin Open Source Domains ↗ v0 ↗ Resources Learn Docs About Blog Changelog Knowledge Base Build AI Apps Web Apps Marketing Sites Platforms Commerce Explore Customers Marketplace Partner Finder AWS Community ↗ Enterprise Pricing Get a Demo Log In Sign Up Scale your app, control your costs Hobby $0 /mo. The perfect starting place for your web app. Import your repo, deploy in seconds Automatic CI/CD Web Application Firewall Global, automated CDN Fluid compute DDoS Mitigation Traffic & performance insights Start deploying Pro Holiday Bundle Pro $ 10 Regular price $ 25 first month $20 /mo. All the tokens and infrastructure you need to ship your idea to production. Everything you need to build and scale your app. All Hobby features, plus: $5 Token Pass included (up to $100 in AI usage) $20 of included usage credit Flat Rate CDN with traffic spike protection Advanced spend management Team collaboration & free viewer seats Cold start prevention Free custom domain Get Holiday Bundle Learn more Start a free trial Enterprise Custom Critical security, performance, observability, platform SLAs, and support. All Pro features, plus: Guest & Team access controls SCIM & Directory Sync Managed WAF Rulesets Multi-region compute & failover 99.99% SLA Advanced Support Get a demo Holiday Bundle renews at $25/month until canceled, plus additional usage and taxes. All prices shown are in USD and exclude value-added tax (VAT), goods and services tax (GST), and other applicable taxes. Taxes are calculated based on your billing address and added to your invoice where required by law. Learn more about taxes . Token Pass Use featured open models for $ 5 on Token Pass or $ 20 on Token Pass Plus per team, per month. No hosting subscription required. Learn more Monthly allowance $5/mo Plus $20/mo GLM 5.3 $ 100 20 × DeepSeek V4.1 Flash 1214 $ 50 10 × Kimi / Kimi 3.1 $ 25 5 × GLM 5.3 Flash $ 25 5 × Ergo 1.0 $ 25 5 × Monthly allowance is shared across all featured models. Learn about Fluid Compute No idle, no waste Only pay for actual execution time, not idle resources. Learn about Spend Management Control your spending Set a limit, get alerts, and we&#x27;ll stop usage before you go over budget. Hobby Pro Enterprise Hobby Pro Enterprise Vercel Delivery Network Ultra-fast, secure by default global application delivery. Vercel Network Global Points of Presence Vercel Regions Automatic Routing HTTPS Certificates TLS/SSL Encryption Traffic Load Balancing Private Inter-Region Network Automatic Region Failover Configurable Routing Reverse Proxy Rewrites Redirects Middleware Support CDN Requests 1M / month included Included in Flat Rate CDN Custom Fast Data Transfer 100 GB / month included Included in Flat Rate CDN Custom Regional pricing ↗ Vercel Firewall Customizable security to protect your applications. Web Application Firewall Custom Firewall Rules Up to 3 Up to 40 Up to 250 IP Blocking Up to 10 Up to 40 Up to 250 System Bypass Rules — Up to 10 Up to 75 Firewall Rate Limit Requests 1M allowed requests / month included Starting at $0.50 per 1M allowed requests Custom OWASP Core Ruleset (managed) — — Custom Bot Management Automated DDoS Mitigation AI Bots (managed ruleset) Bot Protection (managed ruleset) BotID Basic checks included $1 per 1,000 Deep Analysis checks Custom Attack Challenge Mode Priority Projects Add-on $200 / project / month Custom Unverified Bot Visibility & Rules — Firewall & Bot Anomaly Alerts — Traffic Sources (managed ruleset & conditions) — Higher Firewall Limits — 100 rules / 100 IPs / 30 bypasses 500 rules / 500 IPs / 200 bypasses Page Integrity — $2 per 1,000 views Custom Regional pricing ↗ Content, Caching & Optimization Store and cache content close to your customers. Content Delivery Zero-config CDN cache Automated Compression Background Revalidation Stale-While-Revalidate Incremental Static Regeneration (ISR) ISR Reads 1M / month included Starting at $0.40 per 1M Custom ISR Writes 200k / month included Starting at $4 per 1M Custom Bulk Redirects 1K included per project $50 / month per 25K redirects Custom Blob Blob Storage Size 1 GB / month included Starting at $0.023 per GB Custom Blob Simple Operations 10K / month",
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
