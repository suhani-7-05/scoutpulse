import { NextResponse } from "next/server";
import { z } from "zod";
import { execRegisterCompetitor } from "../../../lib/tools-registry";
import { getBaselineSnapshot, removeCompetitor } from "../../../lib/store";

export const maxDuration = 30;

const AddSchema = z.object({
  url: z.string().trim().min(4, "Please enter a valid website URL."),
  name: z.string().trim().max(80).optional(),
  category: z.string().trim().max(80).optional(),
});

function normalizeUrlInput(raw: string): string {
  const trimmed = raw.trim();
  if (/^https?:\/\//i.test(trimmed) || /^[a-z]+:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

function inferNameFromUrl(url: string): string {
  try {
    const host = new URL(url).hostname.replace(/^www\./i, "");
    const stem = host.split(".")[0] || host;
    return stem.replace(/(^\w|-\w)/g, (m) => m.replace("-", " ").toUpperCase());
  } catch {
    return "New Competitor";
  }
}

export async function POST(req: Request) {
  try {
    const parsed = AddSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, error: parsed.error.issues[0]?.message || "Invalid input." },
        { status: 400 }
      );
    }

    const url = normalizeUrlInput(parsed.data.url);
    const name = parsed.data.name || inferNameFromUrl(url);

    const result = await execRegisterCompetitor(
      {
        name,
        url,
        category: parsed.data.category || "Tracked Live Target",
        threatLevel: "medium",
      },
      { source: "agent" }
    );

    if (!result.ok) {
      const status = "blockedByGuardrail" in result && result.blockedByGuardrail ? 400 : 502;
      return NextResponse.json({ ok: false, error: result.error }, { status });
    }

    const baseline = getBaselineSnapshot(result.competitor.id);
    return NextResponse.json({
      ok: true,
      created: result.created,
      guardrailFlagged: result.guardrailFlagged,
      competitor: result.competitor,
      baseline,
      message: result.message,
    });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : "Could not add company." },
      { status: 500 }
    );
  }
}

export async function DELETE(req: Request) {
  try {
    const id = new URL(req.url).searchParams.get("id")?.trim();
    if (!id) {
      return NextResponse.json({ ok: false, error: "Missing competitor id." }, { status: 400 });
    }
    const res = removeCompetitor(id);
    if (!res.removed) {
      return NextResponse.json({ ok: true, removed: false, message: "Already removed or not found." });
    }
    return NextResponse.json({ ok: true, removed: true, name: res.name });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : "Could not remove company." },
      { status: 500 }
    );
  }
}
