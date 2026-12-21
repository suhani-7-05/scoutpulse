import { NextResponse } from "next/server";
import { z } from "zod";
import { hydrateWorkspace, resolveApprovalRequest } from "../../../lib/store";
import { ApprovalRequestSchema, WorkspacePayloadSchema } from "../../../lib/types";

const DecisionSchema = z.object({
  approvalId: z.string().min(1),
  decision: z.enum(["approved", "rejected"]),
  feedback: z.string().max(400).optional(),
  approvalSnapshot: ApprovalRequestSchema.optional(),
  workspace: WorkspacePayloadSchema.optional(),
});

export async function POST(req: Request) {
  try {
    const parsed = DecisionSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, error: "Invalid approval payload.", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    if (parsed.data.workspace) {
      hydrateWorkspace(parsed.data.workspace);
    }

    const result = await resolveApprovalRequest(
      parsed.data.approvalId,
      parsed.data.decision,
      parsed.data.feedback,
      parsed.data.approvalSnapshot
    );

    if (!result.approval) {
      return NextResponse.json({ ok: false, error: result.error ?? "Not found." }, { status: 404 });
    }
    if (result.error) {
      return NextResponse.json({ ok: false, error: result.error, approval: result.approval }, { status: 409 });
    }

    return NextResponse.json({
      ok: true,
      approval: result.approval,
      updatedCompetitor: result.updatedCompetitor,
      updatedSnapshot: result.updatedSnapshot,
    });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : "Approval resolution failed." },
      { status: 500 }
    );
  }
}
