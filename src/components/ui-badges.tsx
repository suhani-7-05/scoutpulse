"use client";

import React from "react";

export function ThreatBadge({ level }: { level: "low" | "medium" | "high" | "critical" }) {
  const styles: Record<string, string> = {
    critical: "bg-rose-500/15 text-rose-300 border-rose-500/30",
    high: "bg-amber-500/15 text-amber-300 border-amber-500/30",
    medium: "bg-sky-500/15 text-sky-300 border-sky-500/30",
    low: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
  };
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide ${styles[level] ?? styles.medium}`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {level}
    </span>
  );
}

export function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    ok: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
    completed: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
    approved: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
    pending: "bg-amber-500/15 text-amber-300 border-amber-500/30",
    running: "bg-indigo-500/15 text-indigo-300 border-indigo-500/30",
    blocked: "bg-rose-500/15 text-rose-300 border-rose-500/30",
    error: "bg-rose-500/15 text-rose-300 border-rose-500/30",
    rejected: "bg-slate-500/20 text-slate-300 border-slate-500/30",
    stopped: "bg-slate-500/20 text-slate-300 border-slate-500/30",
  };
  return (
    <span
      className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${styles[status] ?? "bg-slate-700/40 text-slate-300 border-slate-600/40"}`}
    >
      {status}
    </span>
  );
}

export function PriorityBadge({ priority }: { priority: "P0" | "P1" | "P2" }) {
  const styles = {
    P0: "bg-rose-500/20 text-rose-300 border-rose-500/30",
    P1: "bg-amber-500/20 text-amber-300 border-amber-500/30",
    P2: "bg-slate-600/30 text-slate-300 border-slate-500/40",
  };
  return (
    <span className={`inline-flex rounded border px-1.5 py-0.5 text-[10px] font-bold ${styles[priority]}`}>
      {priority}
    </span>
  );
}

export function AdvantagePill({ advantage }: { advantage: "us" | "competitor" | "parity" }) {
  const map = {
    us: { cls: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30", label: "Our Edge" },
    competitor: { cls: "bg-rose-500/15 text-rose-300 border-rose-500/30", label: "Gap / Risk" },
    parity: { cls: "bg-slate-500/20 text-slate-300 border-slate-500/30", label: "Parity" },
  };
  return (
    <span className={`inline-flex whitespace-nowrap rounded-full border px-2 py-0.5 text-[10px] font-semibold ${map[advantage].cls}`}>
      {map[advantage].label}
    </span>
  );
}
