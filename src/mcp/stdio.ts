import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { createScoutPulseMcpServer } from "./server-factory";

async function main() {
  const server = createScoutPulseMcpServer("mcp_endpoint");
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error("ScoutPulse MCP stdio server running (8 tools registered).");
}

main().catch((err) => {
  console.error("MCP stdio server error:", err);
  process.exit(1);
});
