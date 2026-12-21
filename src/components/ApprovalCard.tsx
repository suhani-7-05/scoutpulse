"use client";

import React, { useState } from "react";
import { BellRing, Check, Database, ShieldAlert, X } from "lucide-react";
import type { ApprovalRequest } from "../lib/types";
import { StatusBadge, ThreatBadge } from "./ui-badges";

export function ApprovalCard({
  approval,
  onResolve,
}: {
  approval: ApprovalRequest;
  onResolve: (approvalId: string, decision: "approved" | "rejected", feedback?: string) => Promise<void>;
}) {
  const [feedback, setFeedback] = useState("");
  const [busy, setBusy] = useState(false);

  const isPending = approval.status === "pending";
  const Icon = approval.actionType === "baseline_update" ? Database : BellRing;

  const handleAction = async (decision: "approved" | "rejected") => {
    setBusy(true);
    try {
      await onResolve(approval.id, decision, feedback);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className={`rounded-xl border p-4 transition ${
        isPending
          ? "border-amber-500/40 bg-amber-950/15 shadow-md shadow-amber-950/20"
          : "border-slate-700/60 bg-slate-900/70"
      }`}
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex items-start gap-2.5">
          <div
            className={`mt-0.5 rounded-lg p-2 ${
              isPending ? "bg-amber-500/20 text-amber-300" : "bg-slate-800 text-slate-400"
            }`}
          >
            <Icon className="h-4 w-4" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-amber-300">
                <ShieldAlert className="h-3 w-3" />
                Needs Your Approval (Human-in-the-Loop)
              </span>
              <StatusBadge status={approval.status} />
              <ThreatBadge level={approval.riskLevel} />
            </div>
            <h4 className="mt-1 text-sm font-semibold text-white">{approval.title}</h4>
            <p className="mt-0.5 text-xs text-slate-300">{approval.summary}</p>
          </div>
        </div>
      </div>

      {/* Payload preview */}
      {approval.actionType === "digest_alert" && typeof approval.payload.digestMarkdown === "string" && (
        <pre className="mt-3 max-h-36 overflow-y-auto whitespace-pre-wrap rounded-lg border border-slate-800 bg-slate-950/70 p-3 font-mono text-[11px] text-slate-300">
          {approval.payload.digestMarkdown}
        </pre>
      )}
      {approval.actionType === "baseline_update" && typeof approval.payload.positioning === "string" && (
        <div className="mt-3 rounded-lg border border-slate-800 bg-slate-950/70 p-3 text-[11px] text-slate-300">
          <span className="font-semibold text-slate-200">New Positioning: </span>
          {approval.payload.positioning}
        </div>
      )}

      {isPending ? (
        <div className="mt-3 space-y-2.5">
          <p className="text-[11px] text-amber-200/80">
            Nothing has been changed yet — click <strong>Approve &amp; Execute</strong> to apply this, or <strong>Reject</strong> to cancel.
          </p>
          <input
            type="text"
            value={feedback}
            onChange={(e) => setFeedback(e.target.value)}
            placeholder="Optional reviewer note (saved to audit log)..."
            className="w-full rounded-lg border border-slate-700 bg-slate-950/70 px-3 py-1.5 text-xs text-slate-200 placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
          />
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={() => handleAction("approved")}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-500 disabled:opacity-50"
            >
              <Check className="h-3.5 w-3.5" />
              {busy ? "Executing..." : "Approve & Execute"}
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => handleAction("rejected")}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-600 bg-slate-800 px-3.5 py-1.5 text-xs font-medium text-slate-200 transition hover:bg-slate-700 disabled:opacity-50"
            >
              <X className="h-3.5 w-3.5" />
              Reject
            </button>
          </div>
        </div>
      ) : (
        <div className="mt-3 rounded-lg border border-slate-800 bg-slate-950/60 px-3 py-2 text-[11px] text-slate-300">
          <span className="font-semibold text-slate-200">Result: </span>
          {approval.executionResult}
          {approval.feedback && <span className="ml-2 text-slate-400">(Note: &ldquo;{approval.feedback}&rdquo;)</span>}
        </div>
      )}
    </div>
  );
}
