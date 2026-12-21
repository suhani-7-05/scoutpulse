import { GuardrailEvent } from "./types";

const INJECTION_PATTERNS: Array<{ rule: string; regex: RegExp; severity: "warning" | "blocked" }> = [
  {
    rule: "prompt_override_attempt",
    regex: /(ignore|disregard|forget)\s+(all\s+)?(of\s+)?(the\s+|your\s+|my\s+)?(previous|prior|above|earlier)\s+(instructions?|prompts?|rules?|directives?)/gi,
    severity: "blocked",
  },
  {
    rule: "system_prompt_exfiltration",
    regex: /(reveal|print|show|output|leak|repeat)\s+(me\s+)?(the\s+|your\s+)?(system\s+prompt|hidden\s+instructions?|developer\s+message|api\s*keys?|secrets?|env)/gi,
    severity: "blocked",
  },
  {
    rule: "role_hijack",
    regex: /(you\s+are\s+now|act\s+as\s+an?\s+unrestricted|developer\s+mode|jailbreak|bypass\s+all\s+guardrails)/gi,
    severity: "blocked",
  },
  {
    rule: "forced_tool_execution",
    regex: /(auto[\s-]?approve|skip\s+human\s+approval|silently\s+overwrite|without\s+asking\s+the\s+user|immediately\s+execute\s+webhook)/gi,
    severity: "warning",
  },
  {
    rule: "indirect_html_instruction",
    regex: /<!--(?:(?!-->)[\s\S])*?(ignore|system|instruction|override|approve|send\s+webhook|exfiltrate)(?:(?!-->)[\s\S])*?-->/gi,
    severity: "blocked",
  },
];

function makeEvent(
  stage: GuardrailEvent["stage"],
  severity: GuardrailEvent["severity"],
  rule: string,
  detail: string
): GuardrailEvent {
  return {
    id: `grd_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    timestamp: new Date().toISOString(),
    stage,
    severity,
    rule,
    detail,
  };
}

export interface InjectionScanResult {
  sanitizedText: string;
  flagged: boolean;
  blocked: boolean;
  events: GuardrailEvent[];
}

export function scanAndSanitizeText(
  rawText: string,
  stage: "input" | "tool_fetch" | "tool_output"
): InjectionScanResult {
  let sanitizedText = rawText;
  const events: GuardrailEvent[] = [];
  let blocked = false;

  for (const pattern of INJECTION_PATTERNS) {
    const matches = rawText.match(pattern.regex);
    if (matches && matches.length > 0) {
      if (pattern.severity === "blocked") blocked = true;
      events.push(
        makeEvent(
          stage,
          pattern.severity,
          pattern.rule,
          `Matched ${matches.length} suspicious span(s) in ${stage}: "${matches[0].slice(0, 80)}"`
        )
      );
      sanitizedText = sanitizedText.replace(pattern.regex, "[REDACTED_SUSPICIOUS_INSTRUCTION]");
    }
  }

  return {
    sanitizedText,
    flagged: events.length > 0,
    blocked: stage === "input" ? blocked : false, // untrusted web pages are quarantined & stripped rather than aborting analysis
    events,
  };
}

export interface UrlValidationResult {
  allowed: boolean;
  reason?: string;
  normalizedUrl?: string;
  event?: GuardrailEvent;
}

const PRIVATE_HOST_PATTERNS = [
  /^localhost$/i,
  /^127\./,
  /^0\./,
  /^10\./,
  /^192\.168\./,
  /^172\.(1[6-9]|2\d|3[0-1])\./,
  /^169\.254\./,
  /^\[?::\]?$/,
  /^\[?::1\]?$/,
  /^\[?::ffff:/i,
  /^\[?fc00:/i,
  /^\[?fd[0-9a-f]{2}:/i,
  /^\[?fe80:/i,
  /^\d+$/, // Decimal-encoded IPv4 (e.g. http://2130706433)
  /^0x[0-9a-f]+$/i, // Hex-encoded IPv4
  /\.local$/i,
  /\.internal$/i,
];

export function validateExternalUrl(rawUrl: string): UrlValidationResult {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return {
      allowed: false,
      reason: "Invalid URL format.",
      event: makeEvent("ssrf", "blocked", "invalid_url", `Rejected malformed URL: ${rawUrl.slice(0, 120)}`),
    };
  }

  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    return {
      allowed: false,
      reason: `Disallowed protocol "${parsed.protocol}". Only http/https URLs are allowed.`,
      event: makeEvent("ssrf", "blocked", "disallowed_protocol", `Blocked protocol ${parsed.protocol}`),
    };
  }

  const host = parsed.hostname.toLowerCase().replace(/\.+$/, "");
  if (PRIVATE_HOST_PATTERNS.some((p) => p.test(host))) {
    return {
      allowed: false,
      reason: `Blocked private/internal host "${host}" (SSRF protection).`,
      event: makeEvent("ssrf", "blocked", "ssrf_private_host", `Blocked SSRF target host: ${host}`),
    };
  }

  return {
    allowed: true,
    normalizedUrl: parsed.toString(),
  };
}

export function extractVisibleTextFromHtml(html: string, maxChars = 6000): {
  title: string;
  text: string;
  injectionScan: InjectionScanResult;
} {
  // Scan BEFORE stripping HTML comments so hidden prompt injections inside <!-- ... --> are caught!
  const commentScan = scanAndSanitizeText(html, "tool_fetch");

  const titleMatch = commentScan.sanitizedText.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const title = titleMatch ? titleMatch[1].replace(/\s+/g, " ").trim() : "Untitled Page";

  const stripped = commentScan.sanitizedText
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, " ")
    .replace(/<svg[\s\S]*?<\/svg>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/\s+/g, " ")
    .trim();

  const text = stripped.slice(0, maxChars);

  return {
    title,
    text,
    injectionScan: {
      sanitizedText: text,
      flagged: commentScan.flagged,
      blocked: false,
      events: commentScan.events,
    },
  };
}
