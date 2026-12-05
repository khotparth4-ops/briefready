/**
 * 3-tier offset-preserving quote verification & LLM item sanitization.
 * Enforces the #1 BriefReady invariant: an unverified quote can NEVER be Confirmed.
 */

import { isValidCategory } from './types.js';
import { unmaskToken } from './pii.js';

export const UNVERIFIED_REASON =
  "The AI's quote could not be found in the request, so this is not treated as confirmed.";

const WORD_CHAR_RE = /[a-zA-Z0-9\u0900-\u097F]/;
const VALID_SINGLE_TOKEN_RE = /^[0-9₹$€£]$/;
const HAS_MEANINGFUL_CHAR_RE = /[a-zA-Z0-9\u0900-\u097F₹$€£]/;

/** Computes character-bigram Dice similarity (0..1) between two strings. */
export function similarity(a, b) {
  if (!a || !b) return 0;
  if (a === b) return 1;
  if (a.length < 2 || b.length < 2) return 0;

  const bigrams = new Map();
  for (let i = 0; i < a.length - 1; i++) {
    const bg = a.slice(i, i + 2);
    bigrams.set(bg, (bigrams.get(bg) || 0) + 1);
  }

  let overlap = 0;
  for (let i = 0; i < b.length - 1; i++) {
    const bg = b.slice(i, i + 2);
    const count = bigrams.get(bg) || 0;
    if (count > 0) {
      overlap += 1;
      bigrams.set(bg, count - 1);
    }
  }

  return (2 * overlap) / (a.length + b.length - 2);
}

/** Normalizes smart quotes, dashes, case, and whitespace, returning text + indexMap into original. */
function buildNormalizedIndex(original) {
  const normChars = [];
  const indexMap = [];
  let prevSpace = false;

  for (let i = 0; i < original.length; i++) {
    const ch = original[i]
      .replace(/[\u2018\u2019]/g, "'")
      .replace(/[\u201C\u201D]/g, '"')
      .replace(/[\u2013\u2014]/g, '-')
      .toLowerCase();

    if (/\s/.test(ch)) {
      if (!prevSpace && normChars.length > 0) {
        normChars.push(' ');
        indexMap.push(i);
        prevSpace = true;
      }
    } else {
      for (let k = 0; k < ch.length; k++) {
        normChars.push(ch[k]);
        indexMap.push(i);
      }
      prevSpace = false;
    }
  }

  if (normChars.length > 0 && normChars[normChars.length - 1] === ' ') {
    normChars.pop();
    indexMap.pop();
  }

  return { normOrig: normChars.join(''), indexMap };
}

/** Normalizes a needle string identically to buildNormalizedIndex. */
function normalizeNeedle(str) {
  return str
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

/** Checks whether a fuzzy window aligns cleanly with word/token boundaries in normOrig. */
function isTokenBoundaryAligned(normOrig, startIdx, endIdx) {
  const startChar = normOrig[startIdx];
  const prevChar = startIdx > 0 ? normOrig[startIdx - 1] : '';
  const endChar = normOrig[endIdx];
  const nextChar = endIdx + 1 < normOrig.length ? normOrig[endIdx + 1] : '';

  const startBroken = WORD_CHAR_RE.test(startChar) && WORD_CHAR_RE.test(prevChar);
  const endBroken = WORD_CHAR_RE.test(endChar) && WORD_CHAR_RE.test(nextChar);
  return !startBroken && !endBroken;
}

/** Extracts all digit sequences from a string to prevent fuzzy matches across altered numbers. */
function extractNumericSignature(str) {
  const nums = str.match(/\d+/g);
  return nums ? nums.join(',') : '';
}

const MAX_FUZZY_NEEDLE_LEN = 160;
const MAX_FUZZY_CANDIDATES = 600;

/** Verifies rawQuote exists in original via Tier 1 (exact), Tier 2 (normalized), or Tier 3 (fuzzy >=0.90). */
export function verifyQuote(original, rawQuote) {
  if (typeof original !== 'string' || typeof rawQuote !== 'string' || !original) {
    return { found: false, verified: false };
  }

  const trimmed = rawQuote.trim();
  if (!trimmed) {
    return { found: false, verified: false };
  }

  // Min-length guard: reject trivial 1-char non-numeric/non-currency quotes (e.g., "a", ".")
  if (trimmed.length < 2 && !VALID_SINGLE_TOKEN_RE.test(trimmed)) {
    return { found: false, verified: false };
  }
  if (!HAS_MEANINGFUL_CHAR_RE.test(trimmed)) {
    return { found: false, verified: false };
  }

  // Tier 1: Exact substring match
  const exactIdx = original.indexOf(trimmed);
  if (exactIdx !== -1) {
    const start = exactIdx;
    const end = exactIdx + trimmed.length;
    return {
      found: true,
      verified: true,
      tier: 'exact',
      quote: { text: original.slice(start, end), start, end },
    };
  }

  // Tier 2: Normalized match mapped back to original offsets via indexMap
  const { normOrig, indexMap } = buildNormalizedIndex(original);
  const normNeedle = normalizeNeedle(trimmed);
  if (!normNeedle || (normNeedle.length < 2 && !VALID_SINGLE_TOKEN_RE.test(normNeedle))) {
    return { found: false, verified: false };
  }

  const normIdx = normOrig.indexOf(normNeedle);
  if (normIdx !== -1) {
    const start = indexMap[normIdx];
    const endIdx = Math.min(normIdx + normNeedle.length - 1, indexMap.length - 1);
    const end = indexMap[endIdx] + 1;
    return {
      found: true,
      verified: true,
      tier: 'normalized',
      quote: { text: original.slice(start, end), start, end },
    };
  }

  // Tier 3: Bounded, token-aligned sliding-window fuzzy match (>= 0.90) for quotes 6..160 chars
  if (normNeedle.length >= 6 && normNeedle.length <= MAX_FUZZY_NEEDLE_LEN && normOrig.length >= 4) {
    const needleNumSig = extractNumericSignature(normNeedle);
    const needleBigrams = new Map();
    for (let i = 0; i < normNeedle.length - 1; i++) {
      const bg = normNeedle.slice(i, i + 2);
      needleBigrams.set(bg, (needleBigrams.get(bg) || 0) + 1);
    }

    let bestScore = 0;
    let bestStart = -1;
    let bestEnd = -1;

    const minWin = Math.max(4, normNeedle.length - 2);
    const maxWin = Math.min(normOrig.length, normNeedle.length + 2);

    // Collect only token-boundary-aligned start positions to avoid mid-word matches and O(N*M) scans
    const startPositions = [];
    for (let i = 0; i <= normOrig.length - minWin; i++) {
      if (normOrig[i] === ' ') continue;
      if (i > 0 && WORD_CHAR_RE.test(normOrig[i]) && WORD_CHAR_RE.test(normOrig[i - 1])) continue;
      startPositions.push(i);
    }

    let checked = 0;
    for (let sIdx = 0; sIdx < startPositions.length && checked < MAX_FUZZY_CANDIDATES; sIdx++) {
      const i = startPositions[sIdx];
      for (let winLen = minWin; winLen <= maxWin && i + winLen <= normOrig.length; winLen++) {
        const endIdx = i + winLen - 1;
        if (normOrig[endIdx] === ' ') continue;
        if (!isTokenBoundaryAligned(normOrig, i, endIdx)) continue;

        checked += 1;
        if (checked > MAX_FUZZY_CANDIDATES) break;

        const candidate = normOrig.slice(i, i + winLen);
        if (needleNumSig !== extractNumericSignature(candidate)) continue;

        // Fast Dice similarity using precomputed needleBigrams
        const remaining = new Map(needleBigrams);
        let overlap = 0;
        for (let k = 0; k < candidate.length - 1; k++) {
          const bg = candidate.slice(k, k + 2);
          const count = remaining.get(bg) || 0;
          if (count > 0) {
            overlap += 1;
            remaining.set(bg, count - 1);
          }
        }
        const sc = (2 * overlap) / (normNeedle.length + candidate.length - 2);

        if (sc >= 0.90 && sc > bestScore + 1e-9) {
          bestScore = sc;
          bestStart = i;
          bestEnd = endIdx;
        }
      }
    }

    if (bestScore >= 0.90 && bestStart !== -1) {
      const start = indexMap[bestStart];
      const end = indexMap[Math.min(bestEnd, indexMap.length - 1)] + 1;
      return {
        found: true,
        verified: true,
        tier: 'fuzzy',
        score: bestScore,
        quote: { text: original.slice(start, end), start, end },
      };
    }
  }

  return { found: false, verified: false };
}

/** Verifies raw LLM items against original text, stripping missing quotes and downgrading unverified confirmed items. */
export function sanitizeAndVerifyLLMItems(original, rawItems, piiReplacements = []) {
  if (!Array.isArray(rawItems)) return [];

  return rawItems.slice(0, 50).map((raw, idx) => {
    const safeRaw = raw && typeof raw === 'object' ? raw : {};
    const status =
      safeRaw.status === 'confirmed' || safeRaw.status === 'unclear' || safeRaw.status === 'missing'
        ? safeRaw.status
        : 'unclear';
    const category = isValidCategory(safeRaw.category) ? safeRaw.category : 'other';
    const priority =
      safeRaw.priority === 1 || safeRaw.priority === 2 || safeRaw.priority === 3
        ? safeRaw.priority
        : 2;
    const rawSummary = unmaskToken(String(safeRaw.summary || '').trim(), piiReplacements);
    const rawReason = safeRaw.reason ? unmaskToken(String(safeRaw.reason).trim(), piiReplacements) : undefined;
    const rawQuestion = safeRaw.question
      ? unmaskToken(String(safeRaw.question).trim(), piiReplacements)
      : undefined;

    // Invariant 2: missing items NEVER carry a quote
    if (status === 'missing') {
      return {
        id: `llm-${idx + 1}`,
        category,
        status: 'missing',
        summary: rawSummary || 'Missing detail',
        reason: rawReason || 'Not mentioned in the client request.',
        question: rawQuestion || `Could you clarify: ${rawSummary || 'this missing detail'}?`,
        priority,
        source: 'llm',
        verified: false,
      };
    }

    const rawQuoteStr =
      typeof safeRaw.quote === 'string'
        ? safeRaw.quote
        : safeRaw.quote && typeof safeRaw.quote.text === 'string'
          ? safeRaw.quote.text
          : '';
    const unmaskedQuote = unmaskToken(rawQuoteStr, piiReplacements);
    const check = verifyQuote(original, unmaskedQuote);

    if (check.found && check.quote) {
      return {
        id: `llm-${idx + 1}`,
        category,
        status,
        summary: rawSummary || check.quote.text,
        quote: check.quote,
        ...(rawReason ? { reason: rawReason } : {}),
        ...(rawQuestion ? { question: rawQuestion } : {}),
        priority,
        source: 'llm',
        verified: true,
      };
    }

    // Invariant 1: unverified confirmed item MUST be downgraded to unclear with no quote
    return {
      id: `llm-${idx + 1}`,
      category,
      status: 'unclear',
      summary: rawSummary || 'Unverified AI observation',
      reason: UNVERIFIED_REASON,
      question: rawQuestion || 'Could you confirm this requirement in writing?',
      priority,
      source: 'llm',
      verified: false,
    };
  });
}
