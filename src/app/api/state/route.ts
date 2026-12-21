import { NextResponse } from "next/server";
import { getPublicStateSnapshot, resetStore } from "../../../lib/store";
import { MCP_TOOL_CATALOG } from "../../../lib/tools-registry";
import { OUR_PRODUCT_PROFILE } from "../../../data/seed";

export async function GET() {
  const snapshot = getPublicStateSnapshot();
  return NextResponse.json({
    ...snapshot,
    ourProduct: OUR_PRODUCT_PROFILE,
    mcpTools: MCP_TOOL_CATALOG,
    mcpEndpoint: "/api/mcp",
  });
}

export async function POST(req: Request) {
  try {
    const body = (await req.json().catch(() => ({}))) as { action?: string };
    if (body.action === "reset") {
      resetStore();
      return NextResponse.json({ ok: true, message: "Demo workspace reset to initial seed state." });
    }
    return NextResponse.json({ ok: false, error: "Unsupported action." }, { status: 400 });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : "State update failed." },
      { status: 500 }
    );
  }
}
