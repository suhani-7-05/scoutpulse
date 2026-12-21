# ScoutPulse — Competitive Intelligence & Change-Monitoring Agent

> Built for the **Nebula9.ai Full Stack GenAI Intern Build Assignment (Dec 2026)**.
>
> **Live Deployment:** https://scoutpulse-4r3d.vercel.app/
> **Demo Video:** *(Paste your 2–5 min face-cam Google Drive link here)*

**ScoutPulse** helps a Product Manager continuously track competitor moves by planning multi-step investigations: loading baseline snapshots, fetching and sanitizing external pages, computing deterministic pricing/feature/positioning diffs, retrieving internal win/loss context (Agentic RAG with query-refinement hints), generating Zod-validated strategic briefings, and **pausing for human approval (HITL)** before updating baselines or dispatching stakeholder alerts.

---

## Key Features

### Backend & Agentic Architecture
- **Multi-Step Tool-Calling Agent (`src/app/api/agent/route.ts`):** Orchestrated with **Vercel AI SDK v7** (`streamText`, `stepCountIs(12)`, `tool()`, `@ai-sdk/google`, `@ai-sdk/openai-compatible`), with **round-robin API key rotation & provider failover** (`src/lib/llm-providers.ts`: multiple Gemini keys + optional **xAI Grok** or **Groq** fallback). Model routing (`fast` vs `primary` tiers) is configurable via env vars, though both tiers currently default to `gemini-3.5-flash-lite`.
- **Model Context Protocol (MCP) Server:**
  - **Live Streamable HTTP endpoint** at `/api/mcp` (`POST`/`GET`/`DELETE`/`OPTIONS`) built with `@modelcontextprotocol/sdk` (`WebStandardStreamableHTTPServerTransport`, stateless mode for Vercel serverless), exposing **9 validated tools** including `register_competitor` for onboarding **any public company URL**.
  - **Local stdio server** at `src/mcp/stdio.ts` (`npm run mcp:stdio`) sharing the exact same `src/lib/tools-registry.ts` tool definitions.
- **Structured Outputs (`src/lib/types.ts`):** Strict **Zod** validation across every tool input, briefing report, diff payload, approval action, and observability trace.
- **Guardrails (`src/lib/guardrails.ts`):**
  - **Direct prompt-injection blocking** on user inputs (blocks instruction-override & system-prompt exfiltration attempts before calling any tool).
  - **Indirect prompt-injection redaction** on fetched HTML (scans raw HTML *including* `<!-- comments -->` before stripping tags so hidden payloads are quarantined before entering LLM context).
  - **SSRF protection** on `fetch_live_page` (blocks `localhost`, loopback, RFC1918 private ranges, cloud metadata `169.254.169.254`, and non-http(s) protocols).
  - **Step limit (`stepCountIs(12)`)** + graceful error recovery for HTTP 429 quota limits, invalid keys, user aborts, and mid-summary spikes (preserving already-saved Briefing Cards instead of failing the whole run).
- **Observability (`src/lib/observability.ts`):** Step-level trace recorder capturing model tier, step count, per-tool latency, token usage, estimated cost, and guardrail triggers — displayed live in the **Observability** tab, with automatic **Langfuse** export when `LANGFUSE_PUBLIC_KEY` and `LANGFUSE_SECRET_KEY` are configured.
- **Resilient Interactive Demo Mode:** If `GOOGLE_GENERATIVE_AI_API_KEY` is not set (or toggled in the UI), the app executes the **exact same real tool registry, diff engine, guardrail scanner, briefings store, and HITL approval gates** through a deterministic streaming engine so evaluators never hit a dead screen.

### Frontend & UX (Next.js App Router + TypeScript + Tailwind)
- **Streaming + Stop Button:** Real-time NDJSON streaming with `AbortController` cancellation (`Stop` button propagates `req.signal` to abort in-flight Gemini calls).
- **Agent Transparency:** Collapsible live **Execution Trace** displaying each step, tool call, validated input/output preview, latency (`ms`), and guardrail status.
- **Generative UI:** Structured **Briefing Cards** (comparison matrix table, threat badges, confidence pill, P0/P1/P2 recommended actions, sources) rather than raw text dumps.
- **Human-in-the-Loop (HITL):** Both `propose_baseline_update` and `propose_digest_alert` **refuse to mutate state directly** — they queue interactive approval cards inline and in the **Approvals** tab where a reviewer can inspect diffs, add feedback, **Approve & Execute**, or **Reject**.
- **Cross-Session Memory:** Persists chat history, Watchlist competitors, snapshots, briefings, approvals, and traces in browser `localStorage` (merged over `/api/state`), plus best-effort `.scoutpulse-store.json` / `/tmp` server storage.
- **Interactive MCP Explorer:** **MCP Server** tab lets anyone ping `POST /api/mcp` with a real JSON-RPC 2.0 `tools/list` request and copy the client config snippet.

---

## Architecture

```text
┌─────────────────────────────────────────────────────────────────────────┐
│                    Next.js App Router UI (TypeScript)                   │
│  Agent Console  │  Approvals (HITL)  │  Briefings  │  Traces  │  MCP   │
└────────┬─────────────────┬──────────────────────────────────┬───────────┘
         │ NDJSON Stream   │ POST /api/approvals              │ JSON-RPC
         ▼                 ▼                                  ▼
┌─────────────────────┐  ┌─────────────────────┐  ┌──────────────────────┐
│  POST /api/agent    │  │  HITL Resolution    │  │  /api/mcp (HTTP) &   │
│  - Input Guardrail  │  │  - Updates baseline │  │  stdio.ts (local)    │
│  - Model Router     │  │  - Webhook dispatch │  │  @modelcontextproto  │
│  - Vercel AI SDK v7 │  └──────────┬──────────┘  └──────────┬───────────┘
│    streamText(<=12) │             │                        │
└────────┬────────────┘             ▼                        ▼
         └────────────────► Shared Tool Registry (src/lib/tools-registry.ts)
                            • list_competitors      • search_competitor_signals
                            • get_competitor_snap   • save_briefing_report
                            • fetch_live_page(SSRF) • propose_baseline_update (HITL)
                            • diff_competitor       • propose_digest_alert (HITL)
                            • register_competitor   (onboard any public URL -> v1)
                                        │
                    ┌───────────────────┴───────────────────┐
                    ▼                                       ▼
          Store (in-memory + JSON)            Observability (In-App + Langfuse)
```

---

## Local Setup

1. **Install dependencies:**
   ```bash
   npm install
   ```
2. **Configure environment variables:**
   Copy `.env.example` to `.env.local` and fill in your free keys:
   ```bash
   cp .env.example .env.local
   ```
   - `GOOGLE_GENERATIVE_AI_API_KEY`: Free tier at https://aistudio.google.com/apikey *(optional for UI preview — Demo Mode runs without it; required for live Gemini orchestration)*.
   - `LANGFUSE_PUBLIC_KEY` / `LANGFUSE_SECRET_KEY`: Optional free Hobby tier at https://cloud.langfuse.com.
   - `DIGEST_WEBHOOK_URL`: Optional Slack/Discord webhook for real dispatch after HITL approval.
3. **Run development server:**
   ```bash
   npm run dev
   ```
   Open http://localhost:3000.
4. **Run automated evals (9 deterministic tests):**
   ```bash
   npm run eval
   ```
5. **Run standalone MCP stdio server (optional):**
   ```bash
   npm run mcp:stdio
   ```

---

## Key Technical Decisions, Alternatives & Trade-offs

1. **Single Next.js App vs. FastAPI + React (two deploys)**
   - *Choice:* Next.js App Router + TypeScript + Vercel AI SDK v7.
   - *Why:* One cohesive repo, zero CORS friction, native serverless deployment on Vercel, and native TypeScript sharing between UI, Zod schemas, tools, and MCP server.
   - *Trade-off:* Serverless runtimes have read-only filesystems and execution timeouts (`maxDuration = 60`), so persistence uses in-memory `globalThis` + best-effort local JSON rather than a persistent SQLite DB.

2. **Typed NDJSON Stream over `useChat` UIMessageChunk Protocol**
   - *Choice:* Server uses Vercel AI SDK v7's `streamText` + `stepCountIs(12)` + `tool()` for orchestration, iterating `result.fullStream` into explicit typed NDJSON events (`tool_call`, `tool_result`, `guardrail`, `briefing`, `approval`, `competitor_registered`, `text_delta`, `trace`).
   - *Why:* AI SDK v7 refactored UI message stream helpers (removing `toUIMessageStreamResponse`), and a small typed NDJSON contract gives full real-time control over inline Generative UI cards, HITL approval widgets, guardrail alerts, and clean `AbortController` stop handling without fragile SDK UI-part casts.
   - *Trade-off:* Slightly more client stream-parsing code (~70 lines) than a drop-in `useChat` hook.

3. **100% Real-Website Baseline Strategy (No Fake Domains)**
   - *Choice:* All 4 default Watchlist competitors are **real, live public websites** (`langfuse.com/pricing`, `langchain.com/pricing`, `linear.app/pricing`, `vercel.com/pricing`) captured at `v1` and fetched live on every check — zero mock `.example` sites.
   - *Why:* Evaluators can verify real pricing signals, compare real industry leaders, and add any other public URL (e.g., `supabase.com/pricing`, `flipkart.com`) via `+ Add` or chat.
   - *Trade-off:* Plain server `fetch()` cannot bypass Cloudflare/anti-bot walls (`403`) or heavy client-side SPAs; production would pair this with Playwright/Firecrawl and scheduled cron checks.

4. **Stateless Streamable HTTP MCP Server (`/api/mcp`)**
   - *Choice:* Native `@modelcontextprotocol/sdk` `WebStandardStreamableHTTPServerTransport` with `sessionIdGenerator: undefined`.
   - *Why:* Runs reliably inside stateless Vercel serverless functions with zero external adapter packages while remaining spec-compliant for external MCP clients and sharing one tool registry with the agent loop.

---

## Known Limitations
- **Serverless multi-user persistence:** On Vercel, separate lambdas do not share memory or `/tmp`. Single-browser persistence is preserved via `localStorage` merging, while a real multi-user production deployment would use **Postgres (Neon/Supabase) or Upstash Redis**.
- **Regex-based prompt-injection guardrails:** Catches common override, exfiltration, and HTML-comment injections fast and deterministically, but sophisticated paraphrased/obfuscated attacks would require a secondary classifier LLM or dedicated firewall.
- **Seeded baselines vs. scheduled web crawling:** All 4 default targets and any `+ Add` URL are real public HTTPS sites fetched live, while automated cron monitoring and multi-field structured tier parsing for arbitrary sites are natural production extensions.
- **No user authentication or signed approvals:** `/api/approvals` has no authentication and accepts a client-supplied approval snapshot for cross-instance serverless hydration, and workspace data is supplied by the browser (`workspace` payload). Intentionally omitted auth so evaluators can test immediately; a production deployment needs auth and server-signed approvals backed by a database.

---

## How I Used AI Tools During Development (and Code I Fixed)

I used AI coding assistance throughout design, scaffolding, and UI implementation to move quickly while verifying every API against the actually installed package versions (`ai@7.1.16`, `@modelcontextprotocol/sdk@1.32.3`, `zod@4.6.7`, `next@16.5.3`).

**Examples of AI-generated code caught and fixed during build verification:**
1. **AI SDK v7 breaking API assumptions:** Initial AI guidance assumed AI SDK v4/v5 patterns (`toUIMessageStreamResponse()` and `result.totalUsage.catch(...)`). Inspecting `node_modules/ai` and running `tsc --noEmit` revealed:
   - `toUIMessageStreamResponse` was removed in `ai@7.1.16`, so I switched to iterating `result.fullStream` with a clean typed NDJSON stream.
   - `result.totalUsage` returns a `PromiseLike<LanguageModelUsage>` without `.catch()` (`TS2339`), which I fixed with `try { const usage = await result.totalUsage; ... } catch { ... }`.
2. **TypeScript target regex flag (`TS1501`):** AI-generated text chunking used `/.{1,42}/gs`, which failed under the default TS target without `es2018`. Replaced with a clearer, allocation-safe `chunkText()` helper loop.
3. **`.gitignore` hiding `.env.example`:** Default `create-next-app` generated `.env*`, which silently ignored the mandatory `.env.example` deliverable. Added `!.env.example` and `.scoutpulse-store.json`.
4. **Offline-fragile `next/font/google` build:** Default template imported `Geist` from Google Fonts, breaking `next build` in restricted/offline environments. Replaced with system UI/mono font stacks in `layout.tsx` and `globals.css`.
5. **Slow default Gemini model causing serverless timeouts:** Live API latency testing showed `gemini-2.5-flash` returned `404` for new keys, `gemini-3.8-flash` timed out (>15s) on a trivial prompt, and `gemini-3.5-flash` took ~14.5s — whereas **`gemini-3.5-flash-lite` responded in ~1.6s**. Updated the default `GEMINI_MODEL` to `gemini-3.5-flash-lite` so multi-step tool loops finish cleanly well inside Vercel's 60s timeout.
6. **Overly broad error regex hiding transient overload messages:** Initial error mapping matched `/not found|404|model/i`, which misclassified Google's *"This model is currently experiencing high demand"* error as *"model not found"*. Tightened to `/not found|404/i && /model/i` so transient capacity errors display accurately with the UI Retry button.
7. **Cross-instance Vercel serverless HITL `404` on approval:** Live deployment QA caught that `/api/agent` and `POST /api/approvals` can execute on separate Vercel serverless instances, causing an in-memory approval ID to return `404` when clicking **Approve & Execute**. Fixed by writing runtime state to `/tmp` on Vercel, passing the schema-validated `approvalSnapshot` to `/api/approvals` for safe server-side rehydration (forcing `status: "pending"`), and merging stream/approval outputs directly into client state.

---

## Eval Suite Results (`npm run eval`)

Nine deterministic checks cover the diff engine, security guardrails (including benign prompt & multi-comment HTML non-false-positive checks), Agentic RAG coverage signals, Zod schema validation, HITL non-mutation & v2 text persistence, and custom URL onboarding:

| Category | Test Case | Status |
|---|---|---|
| Diff Engine | Pricing & Feature Diff Accuracy (Langfuse Baseline) | PASS |
| Guardrails | Direct Prompt-Injection Blocking & Benign Prompt Preservation | PASS |
| Guardrails | Indirect Prompt-Injection Redaction + Benign Multi-Comment Check | PASS |
| Guardrails | SSRF Protection (Internal / Metadata / Encoded URLs) | PASS |
| Retrieval | Agentic RAG Coverage Signal & Refinement | PASS |
| HITL & Schema | Structured Briefing Schema & HITL Gate Non-Mutation | PASS |
| Onboarding | Custom Competitor Registration, SSRF Block & Live Price Diff | PASS |
| Diff Engine | Diff Normalization: Identical Page, Price Format & Real Change | PASS |
| HITL & Schema | Approved Baseline Stores New Page Text (v1 -> v2) | PASS |

**Latest run:** `9/9 passed (100%)`.
