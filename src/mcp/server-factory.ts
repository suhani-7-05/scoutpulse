import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import {
  diffCompetitorInput,
  execDiffCompetitor,
  execFetchLivePage,
  execGetBaseline,
  execListCompetitors,
  execProposeBaselineUpdate,
  execProposeDigestAlert,
  execRegisterCompetitor,
  execSaveBriefing,
  execSearchSignals,
  fetchLivePageInput,
  getBaselineInput,
  listCompetitorsInput,
  proposeBaselineUpdateInput,
  proposeDigestAlertInput,
  registerCompetitorInput,
  runWithTelemetry,
  saveBriefingInput,
  searchSignalsInput,
  ToolExecutionContext,
} from "../lib/tools-registry";

export function createScoutPulseMcpServer(source: "agent" | "mcp_endpoint" = "mcp_endpoint"): McpServer {
  const server = new McpServer({
    name: "scoutpulse-mcp-server",
    version: "1.0.0",
  });

  const ctx: ToolExecutionContext = { source };

  server.registerTool(
    "list_competitors",
    {
      title: "List Tracked Competitors",
      description: "List all tracked competitors, threat levels, URLs, and baseline snapshot versions.",
      inputSchema: listCompetitorsInput.shape,
    },
    async (args) => {
      const result = await runWithTelemetry("list_competitors", args, ctx, () => execListCompetitors(args));
      return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] };
    }
  );

  server.registerTool(
    "get_competitor_snapshot",
    {
      title: "Get Competitor Baseline Snapshot",
      description: "Retrieve a competitor's saved baseline snapshot alongside n8n's reference product profile.",
      inputSchema: getBaselineInput.shape,
    },
    async (args) => {
      const result = await runWithTelemetry("get_competitor_snapshot", args, ctx, () => execGetBaseline(args));
      return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] };
    }
  );

  server.registerTool(
    "fetch_live_page",
    {
      title: "Fetch Live Competitor Page",
      description: "Fetch a public http(s) URL with SSRF protection and prompt-injection HTML sanitization.",
      inputSchema: fetchLivePageInput.shape,
    },
    async (args) => {
      const result = await runWithTelemetry(
        "fetch_live_page",
        args,
        ctx,
        () => execFetchLivePage(args, ctx),
        (r) => Boolean("blockedByGuardrail" in r && r.blockedByGuardrail)
      );
      return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] };
    }
  );

  server.registerTool(
    "diff_competitor_changes",
    {
      title: "Diff Competitor Changes",
      description: "Compute deterministic pricing, feature, positioning, and changelog diffs versus the saved baseline.",
      inputSchema: diffCompetitorInput.shape,
    },
    async (args) => {
      const result = await runWithTelemetry("diff_competitor_changes", args, ctx, () =>
        execDiffCompetitor(args, ctx)
      );
      return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] };
    }
  );

  server.registerTool(
    "search_competitor_signals",
    {
      title: "Search Internal Signals (Agentic RAG)",
      description: "Search win/loss notes, battlecards, and pricing history with retrieval coverage scoring.",
      inputSchema: searchSignalsInput.shape,
    },
    async (args) => {
      const result = await runWithTelemetry("search_competitor_signals", args, ctx, () => execSearchSignals(args));
      return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] };
    }
  );

  server.registerTool(
    "register_competitor",
    {
      title: "Register New Competitor from URL",
      description: "Fetch any public http(s) company URL with SSRF/injection guardrails and save it as a v1 tracked competitor baseline.",
      inputSchema: registerCompetitorInput.shape,
    },
    async (args) => {
      const result = await runWithTelemetry(
        "register_competitor",
        args,
        ctx,
        () => execRegisterCompetitor(args, ctx),
        (r) => Boolean("blockedByGuardrail" in r && r.blockedByGuardrail)
      );
      return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] };
    }
  );

  server.registerTool(
    "save_briefing_report",
    {
      title: "Save Structured Briefing Report",
      description: "Validate with Zod and persist a competitive intelligence briefing report.",
      inputSchema: saveBriefingInput.shape,
    },
    async (args) => {
      const result = await runWithTelemetry("save_briefing_report", args, ctx, () => execSaveBriefing(args));
      return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] };
    }
  );

  server.registerTool(
    "propose_baseline_update",
    {
      title: "Propose Baseline Update (HITL)",
      description: "Queue a baseline snapshot update for human approval before modifying stored history.",
      inputSchema: proposeBaselineUpdateInput.shape,
    },
    async (args) => {
      const result = await runWithTelemetry("propose_baseline_update", args, ctx, () =>
        execProposeBaselineUpdate(args)
      );
      return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] };
    }
  );

  server.registerTool(
    "propose_digest_alert",
    {
      title: "Propose Digest Alert (HITL)",
      description: "Queue a stakeholder Slack/webhook alert digest for human approval before dispatch.",
      inputSchema: proposeDigestAlertInput.shape,
    },
    async (args) => {
      const result = await runWithTelemetry("propose_digest_alert", args, ctx, () => execProposeDigestAlert(args));
      return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] };
    }
  );

  return server;
}
