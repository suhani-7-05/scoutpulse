"use client";

import React from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { CheckCircle2, FileText, Link2, Sparkles } from "lucide-react";
import type { BriefingReport } from "../lib/types";
import { AdvantagePill, PriorityBadge, ThreatBadge } from "./ui-badges";

export function BriefingCard({ briefing }: { briefing: BriefingReport }) {
  return (
    <div className="rounded-xl border border-slate-700/70 bg-slate-900/90 p-5 shadow-lg">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-800 pb-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-medium text-indigo-300">
            <FileText className="h-3.5 w-3.5" />
            <span>Structured Intelligence Briefing</span>
            <span className="text-slate-500">•</span>
            <span className="text-slate-400">{new Date(briefing.createdAt).toLocaleString()}</span>
          </div>
          <h3 className="text-base font-semibold text-white">{briefing.title}</h3>
        </div>
        <div className="flex items-center gap-2">
          <ThreatBadge level={briefing.threatLevel} />
          <span className="rounded-full border border-slate-700 bg-slate-800/80 px-2.5 py-0.5 text-[11px] font-medium text-slate-300">
            Confidence {Math.round(briefing.confidence * 100)}%
          </span>
        </div>
      </div>

      <div className="markdown-body mt-4 text-sm leading-relaxed text-slate-300">
        <ReactMarkdown remarkPlugins={[remarkGfm]}>{briefing.executiveSummary}</ReactMarkdown>
      </div>

      {/* Key Changes */}
      <div className="mt-4">
        <h4 className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
          Verified Changes Detected
        </h4>
        <ul className="space-y-1.5">
          {briefing.keyChanges.map((change, idx) => (
            <li key={idx} className="flex items-start gap-2 rounded-lg bg-slate-800/50 px-3 py-2 text-xs text-slate-200">
              <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-cyan-400" />
              <span>{change}</span>
            </li>
          ))}
        </ul>
      </div>

      {/* Comparison Matrix */}
      <div className="mt-5">
        <h4 className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
          Competitive Comparison Matrix
        </h4>
        <div className="overflow-x-auto rounded-lg border border-slate-800">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-800/70 text-slate-400">
              <tr>
                <th className="px-3 py-2 font-medium">Dimension</th>
                <th className="px-3 py-2 font-medium">EvoFlow AI (Us)</th>
                <th className="px-3 py-2 font-medium">{briefing.competitorName}</th>
                <th className="px-3 py-2 font-medium">Position</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {briefing.comparisonMatrix.map((row, idx) => (
                <tr key={idx} className="bg-slate-900/50 hover:bg-slate-800/40">
                  <td className="px-3 py-2.5 font-medium text-slate-200">
                    <div>{row.dimension}</div>
                    {row.note && <div className="mt-0.5 text-[11px] font-normal text-slate-400">{row.note}</div>}
                  </td>
                  <td className="px-3 py-2.5 text-slate-300">{row.ourPosition}</td>
                  <td className="px-3 py-2.5 text-slate-300">{row.competitorPosition}</td>
                  <td className="px-3 py-2.5">
                    <AdvantagePill advantage={row.advantage} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Recommended Actions */}
      <div className="mt-5">
        <h4 className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
          Recommended PM Actions
        </h4>
        <div className="grid gap-2 sm:grid-cols-2">
          {briefing.recommendedActions.map((item, idx) => (
            <div key={idx} className="rounded-lg border border-slate-800 bg-slate-800/40 p-3 text-xs">
              <div className="flex items-center gap-2">
                <PriorityBadge priority={item.priority} />
                <span className="rounded bg-slate-700/60 px-1.5 py-0.5 text-[10px] font-medium text-slate-300">
                  {item.owner}
                </span>
              </div>
              <div className="mt-2 font-medium text-slate-100">{item.action}</div>
              <div className="mt-1 text-[11px] text-slate-400">{item.rationale}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Sources */}
      <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-800 pt-3">
        <span className="flex items-center gap-1 text-[11px] text-slate-400">
          <Link2 className="h-3 w-3" /> Sources:
        </span>
        {briefing.sources.map((src, idx) => (
          <span
            key={idx}
            className="inline-flex items-center gap-1 rounded-md border border-slate-700/70 bg-slate-800/60 px-2 py-0.5 text-[10px] text-slate-300"
          >
            <CheckCircle2 className="h-2.5 w-2.5 text-emerald-400" />
            {src.label}
          </span>
        ))}
      </div>
    </div>
  );
}
