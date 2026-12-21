import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { createOpenAICompatible } from "@ai-sdk/openai-compatible";
import type { LanguageModel } from "ai";

export interface ProviderCandidate {
  id: string;
  label: string;
  provider: "gemini" | "xai_grok" | "groq";
  modelId: string;
  createModel: () => LanguageModel;
}

const globalForRotation = globalThis as unknown as { __scoutPulseRotationIdx?: number };

function collectGeminiKeys(): string[] {
  const rawList: string[] = [];
  if (process.env.GOOGLE_GENERATIVE_AI_API_KEYS) {
    rawList.push(...process.env.GOOGLE_GENERATIVE_AI_API_KEYS.split(","));
  }
  for (const name of [
    "GOOGLE_GENERATIVE_AI_API_KEY",
    "GOOGLE_GENERATIVE_AI_API_KEY_2",
    "GOOGLE_GENERATIVE_AI_API_KEY_3",
    "GOOGLE_GENERATIVE_AI_API_KEY_4",
  ]) {
    const val = process.env[name];
    if (val) rawList.push(val);
  }
  return [...new Set(rawList.map((k) => k.trim()).filter(Boolean))];
}

export function buildProviderPool(tier: "fast" | "primary"): ProviderCandidate[] {
  const geminiModel =
    tier === "fast"
      ? process.env.GEMINI_FAST_MODEL || "gemini-3.5-flash-lite"
      : process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";

  const pool: ProviderCandidate[] = [];

  // 1. All configured Gemini API keys
  const geminiKeys = collectGeminiKeys();
  geminiKeys.forEach((apiKey, idx) => {
    pool.push({
      id: `gemini_${idx + 1}`,
      label: geminiKeys.length > 1 ? `${geminiModel} (key #${idx + 1})` : geminiModel,
      provider: "gemini",
      modelId: geminiModel,
      createModel: () => createGoogleGenerativeAI({ apiKey })(geminiModel),
    });
  });

  // 2. Optional xAI Grok key (api.x.ai — OpenAI-compatible)
  const xaiKey = process.env.XAI_API_KEY?.trim();
  if (xaiKey) {
    const grokModel = process.env.XAI_MODEL?.trim() || "grok-3-mini";
    pool.push({
      id: "xai_grok",
      label: grokModel,
      provider: "xai_grok",
      modelId: grokModel,
      createModel: () =>
        createOpenAICompatible({
          name: "xai",
          baseURL: "https://api.x.ai/v1",
          apiKey: xaiKey,
        })(grokModel),
    });
  }

  // 3. Optional Groq key (api.groq.com — OpenAI-compatible, super fast free tier)
  const groqKey = process.env.GROQ_API_KEY?.trim();
  if (groqKey) {
    const groqModel = process.env.GROQ_MODEL?.trim() || "llama-3.3-70b-versatile";
    pool.push({
      id: "groq",
      label: groqModel,
      provider: "groq",
      modelId: groqModel,
      createModel: () =>
        createOpenAICompatible({
          name: "groq",
          baseURL: "https://api.groq.com/openai/v1",
          apiKey: groqKey,
        })(groqModel),
    });
  }

  return pool;
}

/**
 * Returns candidates rotated round-robin across requests so API keys are used alternately,
 * avoiding rate limits on any single free-tier key while falling over cleanly on errors.
 */
export function getRotatedProviderCandidates(tier: "fast" | "primary"): ProviderCandidate[] {
  const pool = buildProviderPool(tier);
  if (pool.length <= 1) return pool;

  const start = (globalForRotation.__scoutPulseRotationIdx ?? 0) % pool.length;
  globalForRotation.__scoutPulseRotationIdx = (start + 1) % pool.length;
  return [...pool.slice(start), ...pool.slice(0, start)];
}

export function getConfiguredProviderSummary() {
  const geminiKeys = collectGeminiKeys().length;
  const hasGrok = Boolean(process.env.XAI_API_KEY?.trim());
  const hasGroq = Boolean(process.env.GROQ_API_KEY?.trim());
  return {
    totalKeys: geminiKeys + (hasGrok ? 1 : 0) + (hasGroq ? 1 : 0),
    geminiKeys,
    hasGrok,
    hasGroq,
    llmConfigured: geminiKeys > 0 || hasGrok || hasGroq,
  };
}
