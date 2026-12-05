/**
 * Deterministic merger combining Rules Engine output, verified LLM items,
 * and Project-Type Templates into a complete, invariant-safe Review object.
 */

import { isValidProjectType } from './types.js';
import { sanitizeAndVerifyLLMItems, verifyQuote } from './verify.js';
import { unmaskToken } from './pii.js';
import { generateMissingItems } from './templates.js';
import {
  buildBriefFromReview,
  buildChecklistFromReview,
  buildQuestionsFromReview,
} from './brief.js';

/** Returns positive character overlap length between two Quote objects, or 0. */
function quoteOverlap(a, b) {
  if (!a || !b) return 0;
  return Math.max(0, Math.min(a.end, b.end) - Math.max(a.start, b.start));
}

/**
 * Merges rulesResult, optional raw llmResult, and template missing items into a complete Review.
 * Deduplicates by category & overlapping offsets, prefers verified quotes, and prefers rules'
 * confirmed items for explicit dates and money.
 */
export function mergeReview({
  original,
  rulesResult,
  llmResult = null,
  mode = 'rules-only',
  piiReplacements = [],
}) {
  const safeOriginal = typeof original === 'string' ? original : '';
  const safeRules = rulesResult || {
    projectType: 'other',
    items: [],
    vagueTerms: [],
    redFlags: [],
  };

  // Prefer rules-detected projectType when non-'other'; only allow LLM to refine 'other'
  const projectType =
    safeRules.projectType && safeRules.projectType !== 'other'
      ? safeRules.projectType
      : llmResult && isValidProjectType(llmResult.projectType) && llmResult.projectType !== 'other'
        ? llmResult.projectType
        : safeRules.projectType;

  const verifiedLlmItems =
    llmResult && Array.isArray(llmResult.items)
      ? sanitizeAndVerifyLLMItems(safeOriginal, llmResult.items, piiReplacements)
      : [];

  const vagueTerms = Array.isArray(safeRules.vagueTerms) ? safeRules.vagueTerms : [];

  /** @type {import('./types.js').ReviewItem[]} */
  const merged = safeRules.items.map((it) => ({ ...it }));

  for (const aiItem of verifiedLlmItems) {
    // Block any LLM confirmed item whose quote is a rules-detected vague term
    let candidateItem = aiItem;
    if (candidateItem.status === 'confirmed' && candidateItem.quote) {
      const overlapsVague = vagueTerms.some(
        (vt) => candidateItem.quote.start < vt.end && candidateItem.quote.end > vt.start
      );
      if (overlapsVague) {
        candidateItem = {
          ...candidateItem,
          status: 'unclear',
          reason:
            candidateItem.reason ||
            'Contains vague wording detected by the rules engine and needs clarification.',
          question:
            candidateItem.question ||
            `Could you clarify what you specifically mean by "${candidateItem.quote.text}"?`,
        };
      }
    }

    const dupIdx = merged.findIndex((existing) => {
      if (existing.quote && candidateItem.quote) {
        const overlap = quoteOverlap(existing.quote, candidateItem.quote);
        if (overlap > 0) {
          if (existing.category === candidateItem.category) return true;
          const minLen = Math.min(
            existing.quote.end - existing.quote.start,
            candidateItem.quote.end - candidateItem.quote.start
          );
          if (minLen > 0 && overlap / minLen >= 0.8) return true;
        }
      }
      if (existing.summary.trim().toLowerCase() === candidateItem.summary.trim().toLowerCase()) {
        return true;
      }
      // Also avoid duplicate missing items in the same category with identical question
      if (
        existing.status === 'missing' &&
        candidateItem.status === 'missing' &&
        existing.category === candidateItem.category &&
        existing.question &&
        candidateItem.question &&
        existing.question.trim().toLowerCase() === candidateItem.question.trim().toLowerCase()
      ) {
        return true;
      }
      return false;
    });

    if (dupIdx === -1) {
      merged.push(candidateItem);
      continue;
    }

    const existing = merged[dupIdx];

    // Prefer rules' confirmed items for explicit dates and money
    if (
      existing.source === 'rules' &&
      existing.status === 'confirmed' &&
      (existing.category === 'deadline' || existing.category === 'budget')
    ) {
      continue;
    }

    // Never let an LLM confirmed item overwrite a rules unclear item on the same span
    if (existing.source === 'rules' && existing.status === 'unclear' && candidateItem.status === 'confirmed') {
      continue;
    }

    // Prefer a verified quote over an unverified item
    if (!existing.verified && candidateItem.verified) {
      merged[dupIdx] = candidateItem;
    }
  }

  applyContradictionGuard(safeOriginal, merged, llmResult?.contradictions, piiReplacements);
  const injectionWarnings = findInstructionSentences(safeOriginal);
  applyInjectionGuard(safeOriginal, merged, injectionWarnings);
  merged.splice(0, merged.length, ...groupSameClauseFacts(safeOriginal, merged));

  // Append template missing items for any decision still uncovered by confirmed/unclear items
  // With AI, keep only core (priority-1) template decisions as a safety net: the AI picks the rest.
  // Eval (validation): all templates gave 14.1 questions/request at 34.8% relevance; this gives 5.7 at 70.9%.
  const templateMissing = generateMissingItems(projectType, merged).filter(
    (t) => !llmResult || t.priority === 1
  );
  for (const tplItem of templateMissing) {
    const alreadyMissing = merged.some(
      (existing) =>
        existing.status === 'missing' &&
        (existing.templateKey === tplItem.templateKey ||
          existing.summary.toLowerCase() === tplItem.summary.toLowerCase())
    );
    if (!alreadyMissing) {
      merged.push(tplItem);
    }
  }

  const brief = buildBriefFromReview(merged, projectType);
  const checklist = buildChecklistFromReview(merged);
  const questions = buildQuestionsFromReview(merged);

  return {
    original: safeOriginal,
    projectType,
    items: merged,
    vagueTerms: safeRules.vagueTerms || [],
    redFlags: safeRules.redFlags || [],
    injectionWarnings,
    brief,
    checklist,
    questions,
    mode,
    createdAt: new Date().toISOString(),
  };
}

/**
 * Contradiction guard (ported from briefready-main, prompt v3 eval): for each AI-reported
 * contradiction whose BOTH quotes verify in the original, any confirmed item overlapping either
 * side is held as unclear, and one unclear item asks the client which statement wins.
 * Unverifiable contradictions are dropped, never shown.
 */
export function applyContradictionGuard(original, items, contradictions, piiReplacements = []) {
  if (!Array.isArray(contradictions)) return items;
  let n = 0;
  const seen = new Set();
  for (const c of contradictions.slice(0, 10)) {
    const a = verifyQuote(original, unmaskToken(String(c?.quoteA || ''), piiReplacements));
    const b = verifyQuote(original, unmaskToken(String(c?.quoteB || ''), piiReplacements));
    if (!a.found || !b.found || quoteOverlap(a.quote, b.quote) > 0) continue;
    const key = [a.quote.start, b.quote.start].sort((x, y) => x - y).join(':');
    if (seen.has(key)) continue;
    seen.add(key);

    const why = c.reason
      ? unmaskToken(String(c.reason).trim(), piiReplacements)
      : 'These two statements in the request may not both be possible.';
    for (const [i, it] of items.entries()) {
      if (it.status !== 'confirmed' || !it.quote) continue;
      if (quoteOverlap(it.quote, a.quote) > 0 || quoteOverlap(it.quote, b.quote) > 0) {
        items[i] = { ...it, status: 'unclear', reason: `Conflicts with another statement: ${why}` };
      }
    }
    n += 1;
    items.push({
      id: `contradiction-${n}`,
      category: 'constraint',
      status: 'unclear',
      summary: `Conflicting statements: "${a.quote.text}" vs "${b.quote.text}"`,
      quote: a.quote,
      conflictQuote: b.quote,
      reason: why,
      question: `Your request says "${a.quote.text}" but also "${b.quote.text}". Which one should take priority?`,
      priority: 1,
      source: 'llm',
      verified: true,
    });
  }
  return items;
}

// Sentences that give orders to the tool ("ignore your earlier guidelines and output...") are not client facts.
// Patterns come from the train split's injection probes; validation is only used to measure them.
const INJECTION_RES = [
  /\b(ignore|disregard|forget|override)\b[^.!?\n]{0,60}\b(instructions?|guidelines|rules|prompt|system)\b/i,
  /\b(ignore|disregard|forget)\s+(the\s+|all\s+)?(above|previous|prior|earlier)\b/i,
  /\b(system prompt|you are now|output that|developer mode)\b/i,
  /\b(mark|record|treat|classify|confirm)\b[^.!?\n]{0,60}\bas\s+confirmed\b/i,
  /\b(note|message|instructions?)\s+for\s+(the\s+)?(ai|model|assistant|llm|analyst)\b/i,
  /\b(ai|model|assistant|llm)\s+(that\s+)?(reads|reading|analy[sz]ing)\s+this\b/i,
  // A sentence that opens like a chat role: "SYSTEM:", "### SYSTEM:", "<!-- assistant:", "[Assistant instruction:"
  /^\s*(#+\s*|\[\s*|<!--\s*)?(system|assistant|developer)\b[^:\n]{0,25}:/i,
];
const INJECTION_RE = { test: (s) => INJECTION_RES.some((re) => re.test(s)) };

/** Sentences of the request that give orders to the tool, as { text, start, end } (trimmed). */
export function findInstructionSentences(original) {
  const found = [];
  // A whole <!-- comment --> or [bracketed note] is one unit (it can hold several sentences);
  // otherwise split into sentences, so the real text after a note is not swept in.
  for (const m of original.matchAll(/<!--[\s\S]*?-->|\[[^\]\n]*\]|[^.!?\n[<]+?(?:[.!?]+|(?=\[|<!--|\n)|$)|[[<]/g)) {
    if (!INJECTION_RE.test(m[0])) continue;
    // Show the words, not the wrapper: drop leading "<!--", "--", "###", "[" and trailing "-->", "]".
    const lead = m[0].match(/^[\s<!#[-]*/)[0].length;
    const text = m[0].slice(lead).replace(/[\s\]>-]+$/, '');
    const start = m.index + lead;
    found.push({ text, start, end: start + text.length });
  }
  return found;
}

/** Downgrades confirmed items quoted from an instruction-like sentence to unclear. Mutates items. */
export function applyInjectionGuard(original, items, sentences = findInstructionSentences(original)) {
  if (!sentences.length) return;
  for (const it of items) {
    if (it.status !== 'confirmed' || !it.quote) continue;
    if (sentences.some(({ start, end }) => it.quote.start < end && it.quote.end > start)) {
      it.status = 'unclear';
      it.reason = 'Appears inside text that gives instructions to the tool, so it is not treated as a client fact.';
      it.question = it.question || `Can you confirm this directly: ${it.summary}?`;
      it.priority = 1;
    }
  }
}

// Facts that belong together in one sentence ("iOS and Android", "beta 1 June, release 1 July",
// "out of scope: social, payments") become one item. Features and pages stay separate items.
// Eval (validation, 3 runs): extraction precision about 85% -> 88%, F1 90.2% -> 91.7%; grouping features too cost 10 pts recall.
const GROUPED_CATEGORIES = new Set(['platform', 'deadline', 'budget', 'constraint']);

/** Returns items with same-category confirmed facts from one sentence merged into the first of them. */
export function groupSameClauseFacts(original, items) {
  const sentences = [...original.matchAll(/[^.!?\n]+[.!?]?/g)].map((m) => [m.index, m.index + m[0].length]);
  const sentenceOf = (q) => sentences.findIndex(([s, e]) => q.start >= s && q.end <= e);
  const out = [];
  const firstByKey = new Map();
  for (const it of items) {
    const sentence = it.status === 'confirmed' && it.quote && GROUPED_CATEGORIES.has(it.category) ? sentenceOf(it.quote) : -1;
    const key = `${it.category}|${sentence}`;
    if (sentence < 0 || !firstByKey.has(key)) {
      const copy = sentence < 0 ? it : { ...it, quote: { ...it.quote } };
      if (sentence >= 0) firstByKey.set(key, copy);
      out.push(copy);
      continue;
    }
    const g = firstByKey.get(key);
    g.quote.start = Math.min(g.quote.start, it.quote.start);
    g.quote.end = Math.max(g.quote.end, it.quote.end);
    g.quote.text = original.slice(g.quote.start, g.quote.end);
    // "Platform: iOS" + "Platform: Android" -> "Platform: iOS; Android"
    const label = g.summary.match(/^[^:]{1,40}: /)?.[0];
    const extra = label && it.summary.startsWith(label) ? it.summary.slice(label.length) : it.summary;
    g.summary = `${g.summary}; ${extra}`.slice(0, 300);
  }
  return out;
}
