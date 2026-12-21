import { ChangeItem, CompetitorSnapshot, DiffReport, PricingTier } from "./types";

function scoreToThreat(score: number): DiffReport["threatLevel"] {
  if (score >= 70) return "critical";
  if (score >= 45) return "high";
  if (score >= 20) return "medium";
  return "low";
}

function tierPriceLabel(tier: PricingTier): string {
  return tier.monthlyPriceUsd === null ? "Custom" : `$${tier.monthlyPriceUsd}/mo`;
}

function extractPrices(text: string): string[] {
  // Require at least one comma in the grouped branch so "$2499" isn't truncated to "$249" by "\d{1,3}"
  const matches = text.match(/\$\d{1,3}(?:,\d{3})+(?:\.\d{1,2})?|\$\d+(?:\.\d{1,2})?/g) ?? [];
  const normalized = matches
    .map((m) => {
      const numeric = Number(m.slice(1).replace(/,/g, ""));
      if (!Number.isFinite(numeric)) return "";
      return Number.isInteger(numeric) ? `$${numeric}` : `$${numeric.toFixed(2).replace(/0$/, "")}`;
    })
    .filter(Boolean);
  return [...new Set(normalized)].slice(0, 15);
}

export function computeCompetitorDiff(params: {
  competitorId: string;
  competitorName: string;
  sourceType: DiffReport["sourceType"];
  baseline: CompetitorSnapshot;
  candidate: {
    headline?: string;
    positioning?: string;
    pricingTiers?: PricingTier[];
    features?: string[];
    changelog?: CompetitorSnapshot["changelog"];
    rawText?: string;
  };
  guardrailFlags?: string[];
}): DiffReport {
  const changes: ChangeItem[] = [];
  const { baseline, candidate } = params;

  // 1. Positioning shift
  if (
    candidate.positioning &&
    candidate.positioning.trim().toLowerCase() !== baseline.positioning.trim().toLowerCase()
  ) {
    changes.push({
      kind: "positioning_shift",
      severity: "high",
      area: "Positioning",
      summary: `Strategic positioning shifted from "${baseline.positioning.slice(0, 70)}..." to "${candidate.positioning.slice(0, 90)}..."`,
      before: baseline.positioning,
      after: candidate.positioning,
      impactScore: 68,
    });
  }

  // 2. Pricing tier diffs
  if (candidate.pricingTiers) {
    const baseMap = new Map(baseline.pricingTiers.map((t) => [t.name.toLowerCase(), t]));
    const candMap = new Map(candidate.pricingTiers.map((t) => [t.name.toLowerCase(), t]));

    for (const [key, nextTier] of candMap.entries()) {
      const prevTier = baseMap.get(key);
      if (!prevTier) {
        changes.push({
          kind: "tier_added",
          severity: "high",
          area: `Pricing · ${nextTier.name}`,
          summary: `New pricing tier "${nextTier.name}" added at ${tierPriceLabel(nextTier)} (${nextTier.billingUnit}).`,
          before: null,
          after: `${nextTier.name}: ${tierPriceLabel(nextTier)} (${nextTier.billingUnit})`,
          impactScore: 72,
        });
      } else if (prevTier.monthlyPriceUsd !== nextTier.monthlyPriceUsd) {
        const prev = prevTier.monthlyPriceUsd;
        const next = nextTier.monthlyPriceUsd;
        if (prev !== null && next !== null) {
          const delta = next - prev;
          const pct = prev > 0 ? Math.round((Math.abs(delta) / prev) * 100) : 100;
          const isDecrease = delta < 0;
          changes.push({
            kind: isDecrease ? "price_decrease" : "price_increase",
            severity: pct >= 20 ? "high" : "medium",
            area: `Pricing · ${nextTier.name}`,
            summary: `${nextTier.name} tier ${isDecrease ? "dropped" : "increased"} from $${prev}/mo to $${next}/mo (${isDecrease ? "-" : "+"}$${Math.abs(delta)}, ${pct}%).`,
            before: `$${prev}/mo`,
            after: `$${next}/mo`,
            impactScore: isDecrease ? Math.min(90, 50 + pct) : Math.min(75, 35 + pct),
          });
        } else {
          changes.push({
            kind: "positioning_shift",
            severity: "medium",
            area: `Pricing · ${nextTier.name}`,
            summary: `${nextTier.name} pricing model shifted from ${tierPriceLabel(prevTier)} to ${tierPriceLabel(nextTier)}.`,
            before: tierPriceLabel(prevTier),
            after: tierPriceLabel(nextTier),
            impactScore: 55,
          });
        }
      }
    }

    for (const [key, prevTier] of baseMap.entries()) {
      if (!candMap.has(key)) {
        changes.push({
          kind: "tier_removed",
          severity: "medium",
          area: `Pricing · ${prevTier.name}`,
          summary: `Pricing tier "${prevTier.name}" (${tierPriceLabel(prevTier)}) was removed.`,
          before: `${prevTier.name}: ${tierPriceLabel(prevTier)}`,
          after: null,
          impactScore: 50,
        });
      }
    }
  }

  // 3. Feature diffs
  if (candidate.features) {
    const baseSet = new Set(baseline.features.map((f) => f.trim().toLowerCase()));
    const candSet = new Set(candidate.features.map((f) => f.trim().toLowerCase()));

    for (const feat of candidate.features) {
      if (!baseSet.has(feat.trim().toLowerCase())) {
        const highImpact = /mcp|hitl|human-in-the-loop|eu|sovereign|sap|firewall|soc 2|autonomous|caching/i.test(feat);
        changes.push({
          kind: "feature_added",
          severity: highImpact ? "critical" : "medium",
          area: "Features",
          summary: `New capability launched: "${feat}".`,
          before: null,
          after: feat,
          impactScore: highImpact ? 82 : 42,
        });
      }
    }
    for (const feat of baseline.features) {
      if (!candSet.has(feat.trim().toLowerCase())) {
        changes.push({
          kind: "feature_removed",
          severity: "low",
          area: "Features",
          summary: `Previously listed capability no longer shown: "${feat}".`,
          before: feat,
          after: null,
          impactScore: 22,
        });
      }
    }
  }

  // 4. New changelog entries
  if (candidate.changelog) {
    const baseTitles = new Set(baseline.changelog.map((c) => c.title.trim().toLowerCase()));
    for (const entry of candidate.changelog) {
      if (!baseTitles.has(entry.title.trim().toLowerCase())) {
        const isHigh = entry.category === "pricing" || entry.category === "ai" || entry.category === "security";
        changes.push({
          kind: "changelog_entry",
          severity: isHigh ? "high" : "medium",
          area: `Changelog (${entry.date})`,
          summary: `${entry.title}: ${entry.detail}`,
          before: null,
          after: `${entry.title} — ${entry.detail}`,
          impactScore: isHigh ? 64 : 38,
        });
      }
    }
  }

  // 5. Raw live-page text & price token comparison (for dynamically registered custom URLs)
  if (candidate.rawText && candidate.rawText.trim().length > 0 && baseline.rawSummary) {
    const basePrices = new Set(extractPrices(baseline.rawSummary));
    const candPrices = new Set(extractPrices(candidate.rawText));
    for (const p of candPrices) {
      if (!basePrices.has(p)) {
        changes.push({
          kind: "tier_added",
          severity: "high",
          area: "Live Pricing Signal",
          summary: `New price mention appeared on live page: ${p}`,
          before: basePrices.size ? [...basePrices].join(", ") : null,
          after: p,
          impactScore: 62,
        });
      }
    }
    for (const p of basePrices) {
      if (!candPrices.has(p)) {
        changes.push({
          kind: "tier_removed",
          severity: "medium",
          area: "Live Pricing Signal",
          summary: `Previously observed price mention no longer found: ${p}`,
          before: p,
          after: candPrices.size ? [...candPrices].join(", ") : null,
          impactScore: 48,
        });
      }
    }

    // Token-level content drift score (Jaccard delta on informative words)
    const tokenize = (s: string) =>
      new Set(
        s
          .toLowerCase()
          .split(/[^a-z0-9]+/)
          .filter((w) => w.length >= 4)
      );
    const bTokens = tokenize(baseline.rawSummary);
    const cTokens = tokenize(candidate.rawText);
    if (bTokens.size > 0 && cTokens.size > 0) {
      let overlap = 0;
      for (const tok of bTokens) {
        if (cTokens.has(tok)) overlap += 1;
      }
      const union = bTokens.size + cTokens.size - overlap;
      const driftPct = Math.round((1 - overlap / union) * 100);
      if (driftPct >= 25) {
        changes.push({
          kind: "positioning_shift",
          severity: driftPct >= 55 ? "high" : "medium",
          area: "Live Page Copy",
          summary: `Detected ${driftPct}% content/copy drift versus baseline v${baseline.version}.`,
          before: baseline.rawSummary.slice(0, 120),
          after: candidate.rawText.slice(0, 120),
          impactScore: Math.min(75, driftPct),
        });
      }
    }
  }

  const maxImpact = changes.length ? Math.max(...changes.map((c) => c.impactScore)) : 0;
  const breadthBonus = Math.min(20, changes.length * 3);
  const overallRiskScore = changes.length === 0 ? 0 : Math.min(100, Math.round(maxImpact * 0.8 + breadthBonus));
  const threatLevel = scoreToThreat(overallRiskScore);

  const summary =
    changes.length === 0
      ? `No material changes detected versus baseline v${baseline.version}.`
      : `Detected ${changes.length} change(s) versus baseline v${baseline.version} (${threatLevel.toUpperCase()} risk, score ${overallRiskScore}/100).`;

  return {
    competitorId: params.competitorId,
    competitorName: params.competitorName,
    comparedAt: new Date().toISOString(),
    sourceType: params.sourceType,
    baselineVersion: baseline.version,
    overallRiskScore,
    threatLevel,
    changes,
    summary,
    guardrailFlags: params.guardrailFlags ?? [],
  };
}
