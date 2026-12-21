import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ScoutPulse — Competitive Intelligence & Change-Monitoring Agent",
  description:
    "Full-stack agentic competitive intelligence platform with MCP server, streaming tool transparency, prompt-injection & SSRF guardrails, observability tracing, and human-in-the-loop approvals.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark h-full antialiased">
      <body className="min-h-full bg-[#070b14] font-sans text-slate-100">{children}</body>
    </html>
  );
}
