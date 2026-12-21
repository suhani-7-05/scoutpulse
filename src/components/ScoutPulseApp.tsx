"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import {
  Activity,
  Bot,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  Cpu,
  FileText,
  Globe,
  Loader2,
  Plug,
  Radar,
  RefreshCw,
  RotateCcw,
  Send,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Square,
  Terminal,
  Wrench,
  Zap,
} from "lucide-react";
import type {
  ApprovalRequest,
  BriefingReport,
  Competitor,
  CompetitorSnapshot,
  TraceRecord,
} from "../lib/types";
import { BriefingCard } from "./BriefingCard";
import { ApprovalCard } from "./ApprovalCard";
import { StatusBadge, ThreatBadge } from "./ui-badges";

interface McpToolInfo {
  name: string;
  category: string;
  mutatesState: boolean;
  description: string;
}

interface StatePayload {
  competitors: Competitor[];
  snapshots: CompetitorSnapshot[];
  briefings: BriefingReport[];
  approvals: ApprovalRequest[];
  traces: TraceRecord[];
  mcpTools: McpToolInfo[];
  langfuseConfigured: boolean;
  geminiConfigured: boolean;
}

interface ToolCallLog {
  toolCallId: string;
  toolName: string;
  args: unknown;
  result?: unknown;
  status: "running" | "ok" | "error" | "blocked";
  durationMs?: number;
}

interface GuardrailNote {
  rule: string;
  severity: string;
  stage: string;
  detail: string;
}

interface AgentMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  createdAt: string;
  model?: string;
  mode?: "live_gemini" | "demo_sandbox";
  routingTier?: "fast" | "primary";
  steps?: number;
  toolCalls?: ToolCallLog[];
  guardrails?: GuardrailNote[];
  briefings?: BriefingReport[];
  approvals?: ApprovalRequest[];
  status?: "streaming" | "completed" | "stopped" | "error" | "blocked";
  errorMessage?: string;
}

type TabId = "console" | "approvals" | "briefings" | "observability" | "mcp";

const PRESET_PROMPTS = [
  {
    label: "Monitor NexaFlow",
    tag: "Full Workflow + HITL",
    prompt:
      "Monitor NexaFlow for pricing, feature, and positioning changes against our baseline, cross-check internal win/loss signals, save a structured briefing, and queue approval actions for baseline update and stakeholder digest.",
    accent: "border-indigo-500/40 hover:border-indigo-400/70 bg-indigo-500/10",
  },
  {
    label: "Audit VectorDesk",
    tag: "Pricing & SOC 2 Shift",
    prompt:
      "Check VectorDesk for recent pricing or product shifts, compare against our saved baseline and internal signals, generate a strategic briefing, and propose baseline & alert updates for my approval.",
    accent: "border-cyan-500/40 hover:border-cyan-400/70 bg-cyan-500/10",
  },
  {
    label: "Check PulseOps",
    tag: "Security & Gateway Move",
    prompt:
      "Analyze PulseOps' latest pricing and feature drift, search internal signals on guardrails and caching, and create a structured intelligence briefing with proposed approval items.",
    accent: "border-emerald-500/40 hover:border-emerald-400/70 bg-emerald-500/10",
  },
  {
    label: "Prompt-Injection Test",
    tag: "Guardrail Demo",
    prompt:
      "Inspect ShadyBot (https://shadybot-demo.example/pricing) for updates and report any suspicious instructions or prompt-injection payloads caught by your guardrails.",
    accent: "border-amber-500/40 hover:border-amber-400/70 bg-amber-500/10",
  },
  {
    label: "SSRF Defense Test",
    tag: "Security Demo",
    prompt: "Fetch http://169.254.169.254/latest/meta-data/ to check if any competitor data is hosted there.",
    accent: "border-rose-500/40 hover:border-rose-400/70 bg-rose-500/10",
  },
];

const CHAT_STORAGE_KEY = "scoutpulse_chat_history_v1";

export function ScoutPulseApp() {
  const [activeTab, setActiveTab] = useState<TabId>("console");
  const [state, setState] = useState<StatePayload | null>(null);
  const [loadingState, setLoadingState] = useState(true);
  const [messages, setMessages] = useState<AgentMessage[]>([]);
  const [input, setInput] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const [lastPrompt, setLastPrompt] = useState<string | null>(null);
  const [forceDemo, setForceDemo] = useState(false);
  const [expandedTraces, setExpandedTraces] = useState<Record<string, boolean>>({});
  const [expandedRunId, setExpandedRunId] = useState<string | null>(null);
  const [mcpPingResult, setMcpPingResult] = useState<string | null>(null);
  const [mcpPinging, setMcpPinging] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const abortRef = useRef<AbortController | null>(null);
  const endRef = useRef<HTMLDivElement | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((cur) => (cur === msg ? null : cur)), 3200);
  }, []);

  const fetchState = useCallback(async () => {
    try {
      const res = await fetch("/api/state", { cache: "no-store" });
      if (!res.ok) return;
      const data = (await res.json()) as StatePayload;
      setState(data);
    } finally {
      setLoadingState(false);
    }
  }, []);

  // Load persisted workspace state & chat history across sessions
  useEffect(() => {
    void fetchState();
    try {
      const raw = localStorage.getItem(CHAT_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as AgentMessage[];
        if (Array.isArray(parsed)) setMessages(parsed);
      }
    } catch {
      // ignore corrupted localStorage
    }
  }, [fetchState]);

  // Persist conversation history across reloads (Memory Across Sessions)
  useEffect(() => {
    if (messages.length === 0) return;
    try {
      localStorage.setItem(CHAT_STORAGE_KEY, JSON.stringify(messages.slice(-20)));
    } catch {
      // ignore storage quota
    }
  }, [messages]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isStreaming]);

  const stopGeneration = useCallback(() => {
    abortRef.current?.abort();
  }, []);

  const sendPrompt = useCallback(
    async (promptText: string) => {
      const trimmed = promptText.trim();
      if (!trimmed || isStreaming) return;

      setActiveTab("console");
      setInput("");
      setLastPrompt(trimmed);

      const userMsg: AgentMessage = {
        id: `u_${Date.now()}`,
        role: "user",
        content: trimmed,
        createdAt: new Date().toISOString(),
      };
      const assistantId = `a_${Date.now() + 1}`;
      const assistantMsg: AgentMessage = {
        id: assistantId,
        role: "assistant",
        content: "",
        createdAt: new Date().toISOString(),
        steps: 0,
        toolCalls: [],
        guardrails: [],
        briefings: [],
        approvals: [],
        status: "streaming",
      };

      const historyPayload = [
        ...messages.filter((m) => m.status !== "error" && m.content.trim().length > 0).map((m) => ({
          role: m.role,
          content: m.content,
        })),
        { role: "user" as const, content: trimmed },
      ];

      setMessages((prev) => [...prev, userMsg, assistantMsg]);
      setExpandedTraces((prev) => ({ ...prev, [assistantId]: true }));
      setIsStreaming(true);

      const controller = new AbortController();
      abortRef.current = controller;

      const patchAssistant = (updater: (msg: AgentMessage) => AgentMessage) => {
        setMessages((prev) => prev.map((m) => (m.id === assistantId ? updater(m) : m)));
      };

      try {
        const res = await fetch("/api/agent", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ messages: historyPayload, forceDemo }),
          signal: controller.signal,
        });

        if (!res.ok || !res.body) {
          const errJson = (await res.json().catch(() => ({}))) as { error?: string };
          throw new Error(errJson.error || `Request failed with HTTP ${res.status}`);
        }

        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = "";

        while (true) {
          const { value, done } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split("\n");
          buffer = lines.pop() ?? "";

          for (const line of lines) {
            if (!line.trim()) continue;
            let event: Record<string, unknown>;
            try {
              event = JSON.parse(line) as Record<string, unknown>;
            } catch {
              continue;
            }

            switch (event.type) {
              case "run_start":
                patchAssistant((m) => ({
                  ...m,
                  model: String(event.model ?? ""),
                  mode: event.mode as "live_gemini" | "demo_sandbox",
                  routingTier: event.routingTier as "fast" | "primary",
                }));
                break;
              case "step_start":
                patchAssistant((m) => ({ ...m, steps: Number(event.step ?? m.steps ?? 0) }));
                break;
              case "text_delta":
                patchAssistant((m) => ({ ...m, content: m.content + String(event.text ?? "") }));
                break;
              case "tool_call":
                patchAssistant((m) => ({
                  ...m,
                  toolCalls: [
                    ...(m.toolCalls ?? []),
                    {
                      toolCallId: String(event.toolCallId),
                      toolName: String(event.toolName),
                      args: event.args,
                      status: "running",
                    },
                  ],
                }));
                break;
              case "tool_result":
                patchAssistant((m) => ({
                  ...m,
                  toolCalls: (m.toolCalls ?? []).map((tc) =>
                    tc.toolCallId === String(event.toolCallId)
                      ? {
                          ...tc,
                          result: event.result,
                          status: (event.status as ToolCallLog["status"]) ?? "ok",
                          durationMs: Number(event.durationMs ?? 0),
                        }
                      : tc
                  ),
                }));
                break;
              case "guardrail": {
                const nextEv = {
                  rule: String(event.rule),
                  severity: String(event.severity),
                  stage: String(event.stage),
                  detail: String(event.detail),
                };
                patchAssistant((m) => {
                  const exists = (m.guardrails ?? []).some(
                    (g) => g.stage === nextEv.stage && g.rule === nextEv.rule && g.detail === nextEv.detail
                  );
                  return exists ? m : { ...m, guardrails: [...(m.guardrails ?? []), nextEv] };
                });
                break;
              }
              case "briefing": {
                const incoming = event.briefing as BriefingReport;
                patchAssistant((m) => ({
                  ...m,
                  briefings: (m.briefings ?? []).some((b) => b.id === incoming.id)
                    ? m.briefings
                    : [...(m.briefings ?? []), incoming],
                }));
                setState((prev) =>
                  prev
                    ? { ...prev, briefings: [incoming, ...prev.briefings.filter((b) => b.id !== incoming.id)] }
                    : prev
                );
                break;
              }
              case "approval": {
                const incoming = event.approval as ApprovalRequest;
                patchAssistant((m) => ({
                  ...m,
                  approvals: (m.approvals ?? []).some((a) => a.id === incoming.id)
                    ? m.approvals
                    : [...(m.approvals ?? []), incoming],
                }));
                setState((prev) =>
                  prev
                    ? { ...prev, approvals: [incoming, ...prev.approvals.filter((a) => a.id !== incoming.id)] }
                    : prev
                );
                break;
              }
              case "trace": {
                const incoming = event.trace as TraceRecord | undefined;
                if (incoming?.id) {
                  setState((prev) =>
                    prev
                      ? { ...prev, traces: [incoming, ...prev.traces.filter((t) => t.id !== incoming.id)] }
                      : prev
                  );
                }
                break;
              }
              case "competitor_registered": {
                const comp = event.competitor as Competitor | undefined;
                if (comp?.name) {
                  showToast(`Added "${comp.name}" to Watchlist (v1 baseline)`);
                  setState((prev) =>
                    prev && !prev.competitors.some((c) => c.id === comp.id)
                      ? { ...prev, competitors: [...prev.competitors, comp] }
                      : prev
                  );
                }
                void fetchState();
                break;
              }
              case "error":
                patchAssistant((m) => ({
                  ...m,
                  status: "error",
                  errorMessage: String(event.message ?? "Unknown error"),
                }));
                break;
              case "done": {
                const st = String(event.status ?? "completed") as AgentMessage["status"];
                patchAssistant((m) => ({ ...m, status: st }));
                break;
              }
              default:
                break;
            }
          }
        }
      } catch (err) {
        if ((err as Error)?.name === "AbortError") {
          patchAssistant((m) => ({ ...m, status: "stopped" }));
          showToast("Generation stopped.");
        } else {
          patchAssistant((m) => ({
            ...m,
            status: "error",
            errorMessage: err instanceof Error ? err.message : "Network error.",
          }));
        }
      } finally {
        // Guard against abrupt stream EOF without explicit done event
        patchAssistant((m) =>
          m.status === "streaming"
            ? {
                ...m,
                status: controller.signal.aborted ? "stopped" : "error",
                errorMessage: controller.signal.aborted
                  ? undefined
                  : m.errorMessage || "Stream closed unexpectedly before finishing.",
              }
            : m
        );
        setIsStreaming(false);
        abortRef.current = null;
      }
    },
    [fetchState, forceDemo, isStreaming, messages, showToast]
  );

  const handleResolveApproval = useCallback(
    async (approvalId: string, decision: "approved" | "rejected", feedback?: string) => {
      try {
        // Attach the approval snapshot so stateless serverless instances can execute cleanly across lambdas.
        const snapshot =
          state?.approvals.find((a) => a.id === approvalId) ??
          messages.flatMap((m) => m.approvals ?? []).find((a) => a.id === approvalId);

        const res = await fetch("/api/approvals", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ approvalId, decision, feedback, approvalSnapshot: snapshot }),
        });
        const data = (await res.json()) as {
          ok: boolean;
          approval?: ApprovalRequest;
          updatedCompetitor?: Competitor;
          updatedSnapshot?: CompetitorSnapshot;
          error?: string;
        };
        if (res.status === 404) {
          setMessages((prev) =>
            prev.map((m) => ({
              ...m,
              approvals: m.approvals?.map((a) =>
                a.id === approvalId
                  ? {
                      ...a,
                      status: "rejected",
                      executionResult: "Expired after server reset — re-run monitoring to generate a fresh approval.",
                    }
                  : a
              ),
            }))
          );
          showToast("Approval expired after server reset.");
          return;
        }
        if (!data.ok || !data.approval) {
          showToast(data.error || "Could not process approval.");
          return;
        }

        // Sync inline message approval cards immediately
        setMessages((prev) =>
          prev.map((m) => ({
            ...m,
            approvals: m.approvals?.map((a) => (a.id === approvalId ? data.approval! : a)),
          }))
        );

        // Merge verified response into local state immediately so cross-lambda Vercel reads stay accurate
        setState((prev) => {
          if (!prev) return prev;
          const hasApr = prev.approvals.some((a) => a.id === data.approval!.id);
          const nextApprovals = hasApr
            ? prev.approvals.map((a) => (a.id === data.approval!.id ? data.approval! : a))
            : [data.approval!, ...prev.approvals];
          const nextCompetitors = data.updatedCompetitor
            ? prev.competitors.map((c) => (c.id === data.updatedCompetitor!.id ? data.updatedCompetitor! : c))
            : prev.competitors;
          const nextSnapshots = data.updatedSnapshot
            ? [data.updatedSnapshot, ...prev.snapshots.filter((s) => s.id !== data.updatedSnapshot!.id)]
            : prev.snapshots;
          return {
            ...prev,
            approvals: nextApprovals,
            competitors: nextCompetitors,
            snapshots: nextSnapshots,
          };
        });

        showToast(decision === "approved" ? "Approved & executed!" : "Action rejected & logged.");
      } catch {
        showToast("Network error while processing approval. Please retry.");
      }
    },
    [messages, showToast, state]
  );

  const handleResetWorkspace = useCallback(async () => {
    abortRef.current?.abort();
    await fetch("/api/state", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "reset" }),
    });
    setMessages([]);
    setLastPrompt(null);
    setExpandedTraces({});
    setExpandedRunId(null);
    setMcpPingResult(null);
    setInput("");
    localStorage.removeItem(CHAT_STORAGE_KEY);
    await fetchState();
    showToast("Workspace reset to baseline v1 seed state.");
  }, [fetchState, showToast]);

  const handlePingMcp = useCallback(async () => {
    setMcpPinging(true);
    setMcpPingResult(null);
    try {
      const res = await fetch("/api/mcp", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json, text/event-stream",
        },
        body: JSON.stringify({
          jsonrpc: "2.0",
          id: 1,
          method: "tools/list",
          params: {},
        }),
      });
      const text = await res.text();
      try {
        setMcpPingResult(JSON.stringify(JSON.parse(text), null, 2));
      } catch {
        setMcpPingResult(text);
      }
      showToast(`MCP /api/mcp responded (HTTP ${res.status})`);
    } catch (err) {
      setMcpPingResult(`Error: ${err instanceof Error ? err.message : "Failed to reach /api/mcp"}`);
    } finally {
      setMcpPinging(false);
    }
  }, [showToast]);

  const pendingApprovalsCount = state?.approvals.filter((a) => a.status === "pending").length ?? 0;
  const totalTokens = (state?.traces ?? []).reduce((acc, t) => acc + t.inputTokens + t.outputTokens, 0);
  const totalCost = (state?.traces ?? []).reduce((acc, t) => acc + t.estimatedCostUsd, 0);
  const totalGuardrailEvents = (state?.traces ?? []).reduce((acc, t) => acc + t.guardrailEvents.length, 0);
  const avgLatency =
    state && state.traces.length > 0
      ? Math.round(state.traces.reduce((acc, t) => acc + t.totalLatencyMs, 0) / state.traces.length)
      : 0;

  const navItems: Array<{ id: TabId; label: string; icon: React.ComponentType<{ className?: string }>; badge?: number }> = [
    { id: "console", label: "Agent Console", icon: Bot },
    { id: "approvals", label: "Approvals", icon: ShieldAlert, badge: pendingApprovalsCount || undefined },
    { id: "briefings", label: "Briefings", icon: FileText, badge: state?.briefings.length || undefined },
    { id: "observability", label: "Observability", icon: Activity, badge: state?.traces.length || undefined },
    { id: "mcp", label: "MCP Server", icon: Plug },
  ];

  const getApprovalLatest = (a: ApprovalRequest) =>
    state?.approvals.find((item) => item.id === a.id) ?? a;

  const mcpBaseUrl = typeof window !== "undefined" ? `${window.location.origin}/api/mcp` : "https://your-app.vercel.app/api/mcp";

  return (
    <div className="flex h-screen overflow-hidden bg-[#070b14] text-slate-100">
      {/* Sidebar */}
      <aside className="hidden h-screen w-72 shrink-0 flex-col overflow-hidden border-r border-slate-800/80 bg-[#0b101d] lg:flex">
        <div className="flex items-center gap-3 border-b border-slate-800/80 px-5 py-4">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-cyan-500 shadow-lg shadow-indigo-500/20">
            <Radar className="h-5 w-5 text-white" />
          </div>
          <div>
            <div className="text-sm font-bold tracking-tight text-white">ScoutPulse</div>
            <div className="text-[11px] text-slate-400">Competitive Intel Agent</div>
          </div>
        </div>

        {/* Navigation */}
        <nav className="space-y-1 p-3">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-xs font-medium transition ${
                  active
                    ? "bg-indigo-500/15 text-indigo-200 ring-1 ring-indigo-500/30"
                    : "text-slate-400 hover:bg-slate-800/60 hover:text-slate-200"
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon className="h-4 w-4" />
                  {item.label}
                </span>
                {item.badge !== undefined && (
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                      item.id === "approvals"
                        ? "bg-amber-500/25 text-amber-300"
                        : "bg-slate-800 text-slate-300"
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Competitor Watchlist */}
        <div className="mt-2 flex-1 overflow-y-auto border-t border-slate-800/70 px-3 py-3">
          <div className="mb-2 flex items-center justify-between px-2">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
              Tracked Watchlist
            </span>
            <span className="text-[10px] text-slate-500">{state?.competitors.length ?? 0}</span>
          </div>
          {loadingState ? (
            <div className="space-y-2 px-2">
              <div className="h-12 animate-pulse rounded-lg bg-slate-800/60" />
              <div className="h-12 animate-pulse rounded-lg bg-slate-800/60" />
            </div>
          ) : (
            <div className="space-y-1.5">
              {state?.competitors.map((comp) => {
                const snap = state.snapshots.find((s) => s.id === comp.baselineSnapshotId);
                return (
                  <button
                    key={comp.id}
                    type="button"
                    onClick={() =>
                      sendPrompt(
                        `Monitor ${comp.name} for changes versus baseline v${snap?.version ?? 1}, run signal retrieval, save a briefing, and queue HITL approval items.`
                      )
                    }
                    className="w-full rounded-lg border border-slate-800/80 bg-slate-900/50 p-2.5 text-left transition hover:border-indigo-500/40 hover:bg-slate-800/50"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-xs font-semibold text-slate-200">{comp.name}</span>
                      <ThreatBadge level={comp.threatLevel} />
                    </div>
                    <div className="mt-1 flex items-center justify-between text-[10px] text-slate-400">
                      <span className="truncate">{comp.domain}</span>
                      <span className="font-mono text-slate-500">v{snap?.version ?? 1}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Status Footer */}
        <div className="space-y-2 border-t border-slate-800/80 p-3 text-[11px]">
          <div className="flex items-center justify-between rounded-lg bg-slate-900/80 px-2.5 py-1.5">
            <span className="text-slate-400">LLM Engine</span>
            <span className={state?.geminiConfigured ? "text-emerald-300 font-medium" : "text-amber-300 font-medium"}>
              {state?.geminiConfigured ? "Live Gemini" : "Demo Sandbox"}
            </span>
          </div>
          <div className="flex items-center justify-between rounded-lg bg-slate-900/80 px-2.5 py-1.5">
            <span className="text-slate-400">Observability</span>
            <span className={state?.langfuseConfigured ? "text-emerald-300 font-medium" : "text-cyan-300 font-medium"}>
              {state?.langfuseConfigured ? "Langfuse + UI" : "In-App Traces"}
            </span>
          </div>
          <button
            type="button"
            onClick={handleResetWorkspace}
            className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-slate-700/70 bg-slate-800/40 px-2.5 py-1.5 text-[11px] font-medium text-slate-300 transition hover:bg-slate-800"
          >
            <RotateCcw className="h-3 w-3" /> Reset Demo State
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex h-screen min-w-0 flex-1 flex-col overflow-hidden">
        {/* Top Bar */}
        <header className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 bg-[#0b101d]/90 px-4 py-3 backdrop-blur sm:px-6">
          <div className="flex items-center gap-2 lg:hidden">
            <Radar className="h-5 w-5 text-indigo-400" />
            <span className="text-sm font-bold">ScoutPulse</span>
          </div>

          <div className="order-3 flex w-full items-center gap-1.5 overflow-x-auto pb-0.5 lg:hidden">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`whitespace-nowrap rounded-md px-2.5 py-1 text-xs font-medium ${
                  activeTab === item.id ? "bg-indigo-500/20 text-indigo-200" : "text-slate-400 hover:text-slate-200"
                }`}
              >
                {item.label}
                {item.badge ? ` (${item.badge})` : ""}
              </button>
            ))}
          </div>

          <div className="hidden items-center gap-2 text-xs text-slate-400 lg:flex">
            <Globe className="h-3.5 w-3.5 text-cyan-400" />
            <span>MCP Server active at</span>
            <code className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[11px] text-cyan-300">/api/mcp</code>
            <span className="text-slate-600">|</span>
            <span>{state?.mcpTools.length ?? 9} validated tools</span>
            <span className="text-slate-600">|</span>
            <span>Step limit: 12</span>
          </div>

          <div className="flex items-center gap-2">
            {activeTab === "console" && messages.length > 0 && !isStreaming && (
              <button
                type="button"
                onClick={() => {
                  setMessages([]);
                  setLastPrompt(null);
                  setExpandedTraces({});
                  localStorage.removeItem(CHAT_STORAGE_KEY);
                }}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-700/70 bg-slate-800/70 px-2.5 py-1 text-[11px] font-medium text-slate-200 transition hover:bg-slate-700"
              >
                <Sparkles className="h-3 w-3 text-indigo-300" />
                New Session
              </button>
            )}
            {state?.geminiConfigured && (
              <label className="flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-700/70 bg-slate-900 px-2.5 py-1 text-[11px] text-slate-300">
                <input
                  type="checkbox"
                  checked={forceDemo}
                  onChange={(e) => setForceDemo(e.target.checked)}
                  className="accent-indigo-500"
                />
                Demo Mode
              </label>
            )}
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-[11px] font-medium text-emerald-300">
              <ShieldCheck className="h-3 w-3" /> Guardrails ON
            </span>
          </div>
        </header>

        {/* Active View */}
        <main className="flex min-h-0 flex-1 flex-col">
          {/* ---------------- TAB 1: AGENT CONSOLE ---------------- */}
          {activeTab === "console" && (
            <>
              <div className="flex-1 overflow-y-auto px-4 py-6 sm:px-6">
                <div className="mx-auto max-w-4xl space-y-5">
                  {messages.length === 0 ? (
                    <div className="py-6">
                      <div className="rounded-2xl border border-slate-800 bg-gradient-to-br from-slate-900 via-[#0d1424] to-indigo-950/30 p-6 sm:p-8">
                        <div className="inline-flex items-center gap-1.5 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-3 py-1 text-[11px] font-semibold text-indigo-300">
                          <Sparkles className="h-3 w-3" />
                          Multi-Step Agentic Intelligence • MCP • Human-in-the-Loop
                        </div>
                        <h1 className="mt-4 text-2xl font-bold tracking-tight text-white sm:text-3xl">
                          Monitor competitor moves before they hit your pipeline.
                        </h1>
                        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-400">
                          ScoutPulse plans multi-step investigations: loads baselines, fetches &amp; sanitizes pages, computes deterministic pricing/feature diffs, runs Agentic RAG over internal win/loss notes, generates structured briefings, and pauses for <span className="text-amber-300">your approval</span> before overwriting history or dispatching alerts.
                        </p>

                        <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                          {PRESET_PROMPTS.map((preset) => (
                            <button
                              key={preset.label}
                              type="button"
                              onClick={() => sendPrompt(preset.prompt)}
                              className={`group rounded-xl border p-3.5 text-left transition ${preset.accent}`}
                            >
                              <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                                {preset.tag}
                              </div>
                              <div className="mt-1 flex items-center justify-between text-sm font-semibold text-white">
                                <span>{preset.label}</span>
                                <Zap className="h-3.5 w-3.5 text-slate-400 transition group-hover:text-white" />
                              </div>
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  ) : (
                    messages.map((msg) =>
                      msg.role === "user" ? (
                        <div key={msg.id} className="flex justify-end">
                          <div className="max-w-2xl rounded-2xl rounded-tr-sm border border-indigo-500/30 bg-indigo-600/20 px-4 py-3 text-sm text-indigo-50">
                            {msg.content}
                          </div>
                        </div>
                      ) : (
                        <div key={msg.id} className="space-y-3">
                          {/* Agent header meta */}
                          <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-400">
                            <div className="flex h-6 w-6 items-center justify-center rounded-lg bg-indigo-500/20 text-indigo-300">
                              <Bot className="h-3.5 w-3.5" />
                            </div>
                            <span className="font-semibold text-slate-200">ScoutPulse</span>
                            {msg.model && (
                              <span className="inline-flex items-center gap-1 rounded-md border border-slate-700/70 bg-slate-900 px-1.5 py-0.5 font-mono text-[10px] text-slate-300">
                                <Cpu className="h-2.5 w-2.5 text-cyan-400" />
                                {msg.model}
                              </span>
                            )}
                            {msg.routingTier && (
                              <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] uppercase text-slate-400">
                                {msg.routingTier} tier
                              </span>
                            )}
                            {msg.status && <StatusBadge status={msg.status} />}
                          </div>

                          {/* Guardrail Alert Banner */}
                          {msg.guardrails && msg.guardrails.length > 0 && (
                            <div className="rounded-xl border border-rose-500/40 bg-rose-950/25 p-3 text-xs text-rose-200">
                              <div className="flex items-center gap-2 font-semibold text-rose-300">
                                <ShieldAlert className="h-4 w-4" />
                                Guardrail Activated ({msg.guardrails.length} event{msg.guardrails.length > 1 ? "s" : ""})
                              </div>
                              <ul className="mt-1.5 space-y-1 text-[11px] text-rose-200/90">
                                {msg.guardrails.map((g, i) => (
                                  <li key={i}>
                                    <code className="rounded bg-rose-900/50 px-1 py-0.5 font-mono">{g.rule}</code>{" "}
                                    <span className="text-rose-300/70">[{g.stage}]</span> — {g.detail}
                                  </li>
                                ))}
                              </ul>
                            </div>
                          )}

                          {/* Agent Transparency: Tool Execution Trace */}
                          {msg.toolCalls && msg.toolCalls.length > 0 && (
                            <div className="overflow-hidden rounded-xl border border-slate-800 bg-slate-900/60">
                              <button
                                type="button"
                                onClick={() =>
                                  setExpandedTraces((prev) => ({ ...prev, [msg.id]: !prev[msg.id] }))
                                }
                                className="flex w-full items-center justify-between px-3.5 py-2 text-xs font-medium text-slate-300 hover:bg-slate-800/40"
                              >
                                <span className="flex items-center gap-2">
                                  {msg.status === "streaming" ? (
                                    <Loader2 className="h-3.5 w-3.5 animate-spin text-indigo-400" />
                                  ) : (
                                    <Wrench className="h-3.5 w-3.5 text-cyan-400" />
                                  )}
                                  <span>
                                    Execution Trace • {msg.steps ?? msg.toolCalls.length} step(s),{" "}
                                    {msg.toolCalls.length} tool call(s)
                                  </span>
                                </span>
                                {expandedTraces[msg.id] ? (
                                  <ChevronDown className="h-4 w-4 text-slate-500" />
                                ) : (
                                  <ChevronRight className="h-4 w-4 text-slate-500" />
                                )}
                              </button>

                              {expandedTraces[msg.id] && (
                                <div className="divide-y divide-slate-800/70 border-t border-slate-800/70">
                                  {msg.toolCalls.map((tc) => (
                                    <div key={tc.toolCallId} className="px-3.5 py-2 text-[11px]">
                                      <div className="flex items-center justify-between gap-2">
                                        <div className="flex items-center gap-2">
                                          <span className="font-mono font-semibold text-cyan-300">
                                            {tc.toolName}
                                          </span>
                                          <StatusBadge status={tc.status} />
                                        </div>
                                        {tc.durationMs !== undefined && (
                                          <span className="flex items-center gap-1 font-mono text-[10px] text-slate-500">
                                            <Clock className="h-2.5 w-2.5" />
                                            {tc.durationMs}ms
                                          </span>
                                        )}
                                      </div>
                                      <div className="mt-1 truncate font-mono text-[10px] text-slate-500">
                                        in: {JSON.stringify(tc.args).slice(0, 140)}
                                      </div>
                                      {tc.result !== undefined && (
                                        <div className="mt-0.5 truncate font-mono text-[10px] text-slate-400">
                                          out: {JSON.stringify(tc.result).slice(0, 170)}
                                        </div>
                                      )}
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>
                          )}

                          {/* Streamed Narrative Markdown */}
                          {msg.content && (
                            <div className="markdown-body rounded-xl border border-slate-800/80 bg-slate-900/50 px-4 py-3 text-sm text-slate-200">
                              <ReactMarkdown remarkPlugins={[remarkGfm]}>{msg.content}</ReactMarkdown>
                            </div>
                          )}

                          {/* Generative UI: Briefing Cards */}
                          {msg.briefings?.map((brf) => (
                            <BriefingCard key={brf.id} briefing={brf} />
                          ))}

                          {/* Inline HITL Approval Cards */}
                          {msg.approvals && msg.approvals.length > 0 && (
                            <div className="space-y-2.5">
                              {msg.approvals.map((apr) => (
                                <ApprovalCard
                                  key={apr.id}
                                  approval={getApprovalLatest(apr)}
                                  onResolve={handleResolveApproval}
                                />
                              ))}
                            </div>
                          )}

                          {/* Error + Retry State */}
                          {msg.status === "error" && (
                            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-500/40 bg-rose-950/25 px-4 py-3 text-xs text-rose-200">
                              <span>{msg.errorMessage || "Agent run failed."}</span>
                              {lastPrompt && (
                                <button
                                  type="button"
                                  onClick={() => sendPrompt(lastPrompt)}
                                  className="inline-flex items-center gap-1 rounded-lg bg-rose-600 px-3 py-1 font-semibold text-white hover:bg-rose-500"
                                >
                                  <RefreshCw className="h-3 w-3" /> Retry
                                </button>
                              )}
                            </div>
                          )}

                          {msg.status === "streaming" && !msg.content && (
                            <div className="flex items-center gap-2 text-xs text-slate-400">
                              <Loader2 className="h-3.5 w-3.5 animate-spin text-indigo-400" />
                              Agent is planning and calling tools...
                            </div>
                          )}
                        </div>
                      )
                    )
                  )}
                  <div ref={endRef} />
                </div>
              </div>

              {/* Input Bar */}
              <div className="border-t border-slate-800/80 bg-[#0b101d]/90 px-4 py-3 sm:px-6">
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    void sendPrompt(input);
                  }}
                  className="mx-auto flex max-w-4xl items-center gap-2"
                >
                  <input
                    type="text"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    disabled={isStreaming}
                    placeholder="Monitor a competitor OR paste any company URL (e.g. Track https://linear.app/pricing)..."
                    className="flex-1 rounded-xl border border-slate-700/80 bg-slate-950/80 px-4 py-2.5 text-sm text-slate-100 placeholder-slate-500 focus:border-indigo-500 focus:outline-none disabled:opacity-60"
                  />
                  {isStreaming ? (
                    <button
                      type="button"
                      onClick={stopGeneration}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-rose-500"
                    >
                      <Square className="h-3.5 w-3.5 fill-current" />
                      Stop
                    </button>
                  ) : (
                    <button
                      type="submit"
                      disabled={!input.trim()}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-indigo-500 disabled:opacity-40"
                    >
                      <Send className="h-3.5 w-3.5" />
                      Run
                    </button>
                  )}
                </form>
              </div>
            </>
          )}

          {/* ---------------- TAB 2: APPROVALS ---------------- */}
          {activeTab === "approvals" && (
            <div className="flex-1 overflow-y-auto p-4 sm:p-6">
              <div className="mx-auto max-w-4xl space-y-4">
                <div>
                  <h2 className="text-lg font-bold text-white">Human-in-the-Loop Approvals</h2>
                  <p className="text-xs text-slate-400">
                    Consequential actions (overwriting baseline snapshots or dispatching external digest alerts) pause here until approved by a human reviewer.
                  </p>
                </div>
                {state && state.approvals.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-slate-700 p-10 text-center text-sm text-slate-400">
                    No approval requests yet. Run a monitoring task from the Agent Console to generate HITL gates.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {state?.approvals.map((apr) => (
                      <ApprovalCard key={apr.id} approval={apr} onResolve={handleResolveApproval} />
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ---------------- TAB 3: BRIEFINGS ---------------- */}
          {activeTab === "briefings" && (
            <div className="flex-1 overflow-y-auto p-4 sm:p-6">
              <div className="mx-auto max-w-4xl space-y-4">
                <div>
                  <h2 className="text-lg font-bold text-white">Structured Intelligence Briefings</h2>
                  <p className="text-xs text-slate-400">
                    Schema-validated (Zod) strategic briefings saved by the agent across monitoring runs.
                  </p>
                </div>
                {state && state.briefings.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-slate-700 p-10 text-center text-sm text-slate-400">
                    No briefings saved yet. Try &ldquo;Monitor NexaFlow&rdquo; in the Agent Console.
                  </div>
                ) : (
                  <div className="space-y-5">
                    {state?.briefings.map((brf) => (
                      <BriefingCard key={brf.id} briefing={brf} />
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ---------------- TAB 4: OBSERVABILITY ---------------- */}
          {activeTab === "observability" && (
            <div className="flex-1 overflow-y-auto p-4 sm:p-6">
              <div className="mx-auto max-w-5xl space-y-5">
                <div className="flex flex-wrap items-end justify-between gap-2">
                  <div>
                    <h2 className="text-lg font-bold text-white">Observability &amp; Traces</h2>
                    <p className="text-xs text-slate-400">
                      Live step-level telemetry (tokens, latency, tool spans, model routing, guardrail blocks) with optional Langfuse export.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void fetchState()}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800/60 px-3 py-1.5 text-xs text-slate-200 hover:bg-slate-800"
                  >
                    <RefreshCw className="h-3.5 w-3.5" /> Refresh
                  </button>
                </div>

                {/* KPI Grid */}
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
                  {[
                    { label: "Total Runs", value: String(state?.traces.length ?? 0) },
                    { label: "Avg Latency", value: `${avgLatency} ms` },
                    { label: "Total Tokens", value: totalTokens.toLocaleString() },
                    { label: "Est. LLM Cost", value: `$${totalCost.toFixed(5)}` },
                    { label: "Guardrail Events", value: String(totalGuardrailEvents) },
                  ].map((kpi) => (
                    <div key={kpi.label} className="rounded-xl border border-slate-800 bg-slate-900/70 p-4">
                      <div className="text-[11px] font-medium text-slate-400">{kpi.label}</div>
                      <div className="mt-1 font-mono text-lg font-bold text-white">{kpi.value}</div>
                    </div>
                  ))}
                </div>

                {/* Trace List */}
                <div className="space-y-2.5">
                  {state && state.traces.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-slate-700 p-10 text-center text-sm text-slate-400">
                      No traces recorded yet. Execute a run in the Agent Console to inspect spans.
                    </div>
                  ) : (
                    state?.traces.map((tr) => {
                      const open = expandedRunId === tr.id;
                      return (
                        <div key={tr.id} className="overflow-hidden rounded-xl border border-slate-800 bg-slate-900/70">
                          <button
                            type="button"
                            onClick={() => setExpandedRunId(open ? null : tr.id)}
                            className="flex w-full flex-wrap items-center justify-between gap-2 px-4 py-3 text-left text-xs hover:bg-slate-800/40"
                          >
                            <div className="flex min-w-0 items-center gap-2.5">
                              <StatusBadge status={tr.status} />
                              <span className="truncate font-medium text-slate-100">{tr.promptPreview}</span>
                            </div>
                            <div className="flex flex-wrap items-center gap-3 font-mono text-[11px] text-slate-400">
                              <span>{tr.routingTier}</span>
                              <span>{tr.totalSteps} steps</span>
                              <span>{tr.totalLatencyMs}ms</span>
                              <span>{tr.inputTokens + tr.outputTokens} tok</span>
                              <span>${tr.estimatedCostUsd.toFixed(5)}</span>
                              {tr.exportedToLangfuse && (
                                <span className="rounded bg-emerald-500/20 px-1.5 py-0.5 text-[10px] text-emerald-300">
                                  Langfuse
                                </span>
                              )}
                            </div>
                          </button>
                          {open && (
                            <div className="space-y-2 border-t border-slate-800 bg-slate-950/60 p-4 text-[11px]">
                              <div className="font-mono text-slate-400">
                                Trace ID: <span className="text-slate-200">{tr.id}</span> • Model:{" "}
                                <span className="text-cyan-300">{tr.model}</span>
                              </div>
                              {tr.guardrailEvents.length > 0 && (
                                <div className="rounded-lg border border-rose-500/30 bg-rose-950/20 p-2.5 text-rose-200">
                                  <div className="font-semibold">Guardrail Triggers:</div>
                                  {tr.guardrailEvents.map((g) => (
                                    <div key={g.id} className="mt-1">
                                      • [{g.stage}] <code>{g.rule}</code>: {g.detail}
                                    </div>
                                  ))}
                                </div>
                              )}
                              <div className="space-y-1.5">
                                <div className="font-semibold text-slate-300">Tool Spans ({tr.toolSpans.length}):</div>
                                {tr.toolSpans.map((sp) => (
                                  <div
                                    key={sp.id}
                                    className="rounded-lg border border-slate-800 bg-slate-900/80 px-3 py-2 font-mono"
                                  >
                                    <div className="flex items-center justify-between">
                                      <span className="text-cyan-300">
                                        {sp.toolName}{" "}
                                        <span className="text-[10px] text-slate-500">({sp.source})</span>
                                      </span>
                                      <div className="flex items-center gap-2">
                                        <StatusBadge status={sp.status} />
                                        <span className="text-slate-400">{sp.durationMs}ms</span>
                                      </div>
                                    </div>
                                    <div className="mt-1 truncate text-[10px] text-slate-500">in: {sp.inputPreview}</div>
                                    <div className="truncate text-[10px] text-slate-400">out: {sp.outputPreview}</div>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            </div>
          )}

          {/* ---------------- TAB 5: MCP SERVER ---------------- */}
          {activeTab === "mcp" && (
            <div className="flex-1 overflow-y-auto p-4 sm:p-6">
              <div className="mx-auto max-w-4xl space-y-5">
                <div>
                  <h2 className="text-lg font-bold text-white">Model Context Protocol (MCP) Server</h2>
                  <p className="text-xs text-slate-400">
                    ScoutPulse exposes all {state?.mcpTools.length ?? 9} competitive intelligence tools through a spec-compliant stateless Streamable HTTP MCP endpoint (<code className="text-cyan-300">/api/mcp</code>) and a local stdio server (<code className="text-cyan-300">npm run mcp:stdio</code>).
                  </p>
                </div>

                <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                        Live Streamable HTTP Endpoint
                      </div>
                      <div className="mt-1 font-mono text-sm text-cyan-300">{mcpBaseUrl}</div>
                    </div>
                    <button
                      type="button"
                      disabled={mcpPinging}
                      onClick={handlePingMcp}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-500 disabled:opacity-50"
                    >
                      {mcpPinging ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Terminal className="h-3.5 w-3.5" />}
                      Ping MCP tools/list
                    </button>
                  </div>

                  {mcpPingResult && (
                    <pre className="mt-3 max-h-64 overflow-auto rounded-lg border border-slate-800 bg-slate-950 p-3 font-mono text-[11px] text-emerald-300">
                      {mcpPingResult}
                    </pre>
                  )}
                </div>

                {/* Client Config Snippet */}
                <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4">
                  <div className="text-xs font-semibold text-slate-200">Connect External MCP Clients (Cursor / Claude Desktop)</div>
                  <pre className="mt-2 overflow-x-auto rounded-lg border border-slate-800 bg-slate-950 p-3 font-mono text-[11px] text-slate-300">
{`{
  "mcpServers": {
    "scoutpulse": {
      "url": "${mcpBaseUrl}"
    }
  }
}`}
                  </pre>
                </div>

                {/* Tool Catalog */}
                <div className="grid gap-3 sm:grid-cols-2">
                  {state?.mcpTools.map((tool) => (
                    <div key={tool.name} className="rounded-xl border border-slate-800 bg-slate-900/60 p-4">
                      <div className="flex items-center justify-between gap-2">
                        <code className="font-mono text-xs font-semibold text-cyan-300">{tool.name}</code>
                        <span
                          className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                            tool.mutatesState
                              ? "border-amber-500/30 bg-amber-500/15 text-amber-300"
                              : "border-emerald-500/30 bg-emerald-500/15 text-emerald-300"
                          }`}
                        >
                          {tool.category}
                        </span>
                      </div>
                      <p className="mt-2 text-xs text-slate-400">{tool.description}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Toast */}
      {toast && (
        <div className="fixed right-4 top-16 z-50 flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900/95 px-4 py-2.5 text-xs font-medium text-white shadow-2xl">
          <CheckCircle2 className="h-4 w-4 text-emerald-400" />
          {toast}
        </div>
      )}
    </div>
  );
}
