import {
  maskPII,
  mergeReview,
  runRulesEngine,
  runRulesOnlyReview,
} from "../../../shared/index.js";
import {
  analyzeRequestSchema,
  reviewSchema,
} from "../schemas/briefSchema.js";
import {
  analyzeWithGemini,
  hasConfiguredApiKey,
} from "./geminiService.js";

export const FALLBACK_REASON =
  "AI unavailable, showing rules-only review. Check it carefully.";

const DEFAULT_RATE_WINDOW_MS = 60_000;
const DEFAULT_RATE_MAX = 20;
const MAX_RATE_BUCKETS = 1000;
// shortcut: per-instance memory, so on Vercel each warm instance counts separately and cold starts reset it;
// move to a shared store (e.g. Vercel KV / Upstash) if Gemini spend must be capped across instances.
const aiRateBuckets = new Map();

/** Clears in-memory AI rate limit counters (used by tests). */
export function resetAiRateLimit() {
  aiRateBuckets.clear();
}

/** Returns current number of tracked IP rate-limit buckets (used by tests). */
export function getAiRateBucketCount() {
  return aiRateBuckets.size;
}

/** Simple sliding-window IP rate limiter for AI-backed analyze requests. */
function checkAiRateLimit(clientKey, { windowMs = DEFAULT_RATE_WINDOW_MS, maxRequests = DEFAULT_RATE_MAX, now = Date.now() } = {}) {
  const key = String(clientKey || "unknown");
  const cutoff = now - windowMs;
  const existing = aiRateBuckets.get(key) || [];
  const recent = existing.filter((ts) => ts > cutoff);
  if (recent.length >= maxRequests) {
    aiRateBuckets.set(key, recent);
    return false;
  }

  // Prune expired buckets and strictly cap total active entries to prevent unbounded memory growth
  if (!aiRateBuckets.has(key) && aiRateBuckets.size >= MAX_RATE_BUCKETS) {
    for (const [k, list] of aiRateBuckets.entries()) {
      const pruned = list.filter((ts) => ts > cutoff);
      if (pruned.length === 0) aiRateBuckets.delete(k);
      else aiRateBuckets.set(k, pruned);
    }
    while (aiRateBuckets.size >= MAX_RATE_BUCKETS) {
      const oldestKey = aiRateBuckets.keys().next().value;
      if (oldestKey === undefined) break;
      aiRateBuckets.delete(oldestKey);
    }
  }

  recent.push(now);
  aiRateBuckets.set(key, recent);
  return true;
}

/** Validates a Review object safely without leaking unhandled Zod exceptions. */
function safeReviewResponse(candidate, fallbackReason, logger) {
  const parsed = reviewSchema.safeParse(candidate);
  if (!parsed.success) {
    if (logger && typeof logger.error === "function") {
      logger.error("Review schema validation failed.");
    }
    return {
      status: 500,
      body: { error: "Internal analysis error." },
    };
  }
  return {
    status: 200,
    body: {
      review: parsed.data,
      fallbackReason,
    },
  };
}

/**
 * Builds the standardized GET /api/health JSON payload for Express and Vercel.
 * Filters out missing, empty, or placeholder ("your_gemini_api_key_here") API keys.
 */
export function getHealthPayload(
  service = "briefready-server",
  env = process.env
) {
  return {
    ok: true,
    service,
    hasApiKey: hasConfiguredApiKey(env),
    provider: "Google Gemini",
  };
}

/**
 * Unified POST /api/analyze handler shared by Express (server/src/routes/analyze.js)
 * and Vercel serverless functions (api/analyze.js).
 *
 * Guarantees:
 * - Safe JSON.parse try/catch on string bodies -> 400 on malformed JSON.
 * - Zod validation (1..5000 chars, supports `text` and legacy `requestText`).
 * - Outbound-only PII masking when `maskPii` is true, with placeholder unmasking
 *   before verifyQuote() inside mergeReview().
 * - Zero logging of user request text.
 * - Automatic 200 rules-only fallback on missing/placeholder key, timeout, or AI error.
 */
export async function handleAnalyzeRequest(rawBody, options = {}) {
  const {
    env = process.env,
    callGemini = analyzeWithGemini,
    logger = console,
    clientIp = "unknown",
    rateLimit = {},
  } = options;

  let bodyObj;
  if (typeof rawBody === "string") {
    try {
      bodyObj = rawBody.trim() ? JSON.parse(rawBody) : {};
    } catch {
      return {
        status: 400,
        body: { error: "Malformed JSON in request body." },
      };
    }
  } else if (rawBody === null || rawBody === undefined) {
    bodyObj = {};
  } else if (typeof rawBody === "object" && !Array.isArray(rawBody)) {
    bodyObj = rawBody;
  } else {
    return {
      status: 400,
      body: { error: "Invalid request payload." },
    };
  }

  const parsed = analyzeRequestSchema.safeParse(bodyObj);
  if (!parsed.success) {
    return {
      status: 400,
      body: {
        error: parsed.error.issues[0]?.message || "Invalid request payload.",
      },
    };
  }

  const { text, rulesOnly, maskPii } = parsed.data;

  // Explicit rules-only request: never touch network or mask original text
  if (rulesOnly) {
    return safeReviewResponse(runRulesOnlyReview(text), null, logger);
  }

  // No real server-side API key configured: automatic 200 rules-only fallback
  if (!hasConfiguredApiKey(env)) {
    return safeReviewResponse(runRulesOnlyReview(text), FALLBACK_REASON, logger);
  }

  // Enforce per-IP rate limit only when AI mode is active
  if (rateLimit !== false && !checkAiRateLimit(clientIp, rateLimit)) {
    return {
      status: 429,
      body: {
        error:
          "Too many AI analysis requests. Please wait a moment or switch to rules-only mode.",
      },
    };
  }

  try {
    const rulesResult = runRulesEngine(text);
    let textForModel = text;
    let piiReplacements = [];

    if (maskPii) {
      const masked = maskPII(text);
      textForModel = masked.maskedText;
      piiReplacements = masked.replacements;
    }

    const llmResult = await callGemini(textForModel, { env });

    const mergedReview = mergeReview({
      original: text,
      rulesResult,
      llmResult,
      mode: "ai",
      piiReplacements,
    });

    const validated = reviewSchema.safeParse(mergedReview);
    if (!validated.success) {
      throw new Error("INVALID_MERGED_REVIEW");
    }

    return {
      status: 200,
      body: {
        review: validated.data,
        fallbackReason: null,
      },
    };
  } catch (err) {
    // Privacy: never log requestText or raw error messages that could echo prompt text.
    const safeTag =
      (err && typeof err.code === "string" && err.code) ||
      (err && typeof err.name === "string" && err.name) ||
      "AI_ERROR";
    if (logger && typeof logger.error === "function") {
      // Status is a number only (e.g. 400 bad key, 403 key restricted, 429 quota), never message text.
      const status = Number.isInteger(err?.status) ? err.status : "";
      logger.error("AI analyze failed, falling back to rules-only:", safeTag, status);
    }

    return safeReviewResponse(runRulesOnlyReview(text), FALLBACK_REASON, logger);
  }
}
