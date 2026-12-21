import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import { createScoutPulseMcpServer } from "../../../mcp/server-factory";
import { MCP_TOOL_CATALOG } from "../../../lib/tools-registry";

export const maxDuration = 60;

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, mcp-session-id, Accept",
};

function withCors(res: Response): Response {
  const headers = new Headers(res.headers);
  for (const [k, v] of Object.entries(CORS_HEADERS)) {
    headers.set(k, v);
  }
  return new Response(res.body, {
    status: res.status,
    statusText: res.statusText,
    headers,
  });
}

export async function POST(req: Request) {
  const server = createScoutPulseMcpServer("mcp_endpoint");
  const transport = new WebStandardStreamableHTTPServerTransport({
    sessionIdGenerator: undefined, // Stateless mode for Vercel serverless reliability
    enableJsonResponse: true,
  });

  try {
    await server.connect(transport);
    const response = await transport.handleRequest(req);
    return withCors(response);
  } catch (err) {
    return new Response(
      JSON.stringify({
        jsonrpc: "2.0",
        error: { code: -32603, message: err instanceof Error ? err.message : "MCP internal error" },
        id: null,
      }),
      {
        status: 500,
        headers: { "Content-Type": "application/json", ...CORS_HEADERS },
      }
    );
  } finally {
    await transport.close().catch(() => {});
    await server.close().catch(() => {});
  }
}

export async function GET() {
  return new Response(
    JSON.stringify({
      server: "scoutpulse-mcp-server",
      version: "1.0.0",
      transport: "Streamable HTTP (stateless)",
      endpoint: "/api/mcp",
      usage: "Send MCP JSON-RPC 2.0 POST requests (e.g. initialize, tools/list, tools/call) to /api/mcp.",
      tools: MCP_TOOL_CATALOG,
    }),
    {
      status: 200,
      headers: { "Content-Type": "application/json", ...CORS_HEADERS },
    }
  );
}

export async function DELETE() {
  return new Response(JSON.stringify({ ok: true, message: "Stateless MCP endpoint — no session to close." }), {
    status: 200,
    headers: { "Content-Type": "application/json", ...CORS_HEADERS },
  });
}

export async function OPTIONS() {
  return new Response(null, { status: 204, headers: CORS_HEADERS });
}
