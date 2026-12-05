import { runRulesOnlyReview } from "../../../shared/index.js";

export const OFFLINE_FALLBACK_MESSAGE =
  "Server offline — showing local rules-only review. Check it carefully.";

export const RATE_LIMIT_FALLBACK_MESSAGE =
  "Too many AI reviews in a minute, so this is a rules-only review. Try AI again shortly.";

/**
 * Checks backend health & whether a server-side Gemini API key is configured.
 * Never throws on offline servers; returns an offline descriptor instead.
 */
export async function checkHealth({ signal } = {}) {
  try {
    const res = await fetch("/api/health", { signal });
    if (!res.ok) {
      return { ok: false, hasApiKey: false, offline: true };
    }
    const data = await res.json();
    return {
      ok: Boolean(data?.ok),
      hasApiKey: Boolean(data?.hasApiKey),
      provider: data?.provider || "Google Gemini",
      offline: false,
    };
  } catch (err) {
    if (err?.name === "AbortError") throw err;
    return { ok: false, hasApiKey: false, offline: true };
  }
}

/**
 * Calls POST /api/analyze with AbortController support.
 * - On 400 validation errors, throws a plain-language Error.
 * - On AbortError (user clicked Cancel), rethrows AbortError without fallback.
 * - On network errors or 5xx responses, automatically falls back to local
 *   shared/ runRulesOnlyReview(text) so the app works completely offline.
 *
 * @param {string} text
 * @param {{ rulesOnly?: boolean, maskPii?: boolean, signal?: AbortSignal }} [options]
 * @returns {Promise<{ review: import('../../../shared/types.js').Review, fallbackReason: string | null }>}
 */
export async function analyzeRequest(
  text,
  { rulesOnly = false, maskPii = true, signal } = {}
) {
  const trimmed = String(text ?? "").trim();
  if (!trimmed) {
    throw new Error("Please paste a client request before analyzing.");
  }
  if (trimmed.length > 5000) {
    throw new Error("Request must be 5,000 characters or fewer.");
  }

  try {
    const res = await fetch("/api/analyze", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        text: trimmed,
        rulesOnly: Boolean(rulesOnly),
        maskPii: Boolean(maskPii),
      }),
      signal,
    });

    if (res.status === 400) {
      const errData = await res.json().catch(() => ({}));
      const validationErr = new Error(
        errData.error || "Please check your request text and try again."
      );
      validationErr.isValidation = true;
      throw validationErr;
    }

    if (res.status === 429) {
      const errData = await res.json().catch(() => ({}));
      return {
        review: runRulesOnlyReview(trimmed),
        fallbackReason: errData.error || RATE_LIMIT_FALLBACK_MESSAGE,
      };
    }

    if (!res.ok) {
      return {
        review: runRulesOnlyReview(trimmed),
        fallbackReason: OFFLINE_FALLBACK_MESSAGE,
      };
    }

    const data = await res.json();
    if (!data || !data.review || !Array.isArray(data.review.items)) {
      return {
        review: runRulesOnlyReview(trimmed),
        fallbackReason: OFFLINE_FALLBACK_MESSAGE,
      };
    }

    return {
      review: data.review,
      fallbackReason: data.fallbackReason ?? null,
    };
  } catch (err) {
    if (err?.name === "AbortError" || err?.isValidation) {
      throw err;
    }
    // Network error / backend unreachable -> seamless client-side rules-only fallback
    return {
      review: runRulesOnlyReview(trimmed),
      fallbackReason: OFFLINE_FALLBACK_MESSAGE,
    };
  }
}
