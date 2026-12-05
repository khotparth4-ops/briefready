/**
 * Deterministic Brief, Deliverables Checklist, and Client Questions builders.
 * Enforces Invariants 3 & 4: Brief fields and verified checklist badges derive
 * SOLELY from ReviewItems with status === 'confirmed' && verified === true.
 */

import { BRIEF_FIELD_DEFS, PROJECT_TYPE_LABELS, TBC } from './types.js';

/** Returns true only if item is confirmed AND backed by a code-verified quote with valid offsets. */
function isVerifiedConfirmed(item) {
  return Boolean(
    item &&
      item.status === 'confirmed' &&
      item.verified === true &&
      item.quote &&
      typeof item.quote.text === 'string' &&
      item.quote.text.length > 0 &&
      typeof item.quote.start === 'number' &&
      typeof item.quote.end === 'number' &&
      item.quote.start >= 0 &&
      item.quote.end > item.quote.start
  );
}

/** Deduplicates quote texts while preserving order and joining them cleanly. */
function joinConfirmedQuotes(items) {
  const seen = new Set();
  const texts = [];
  const ids = [];

  for (const item of items) {
    const qText = item.quote.text.trim();
    const key = qText.toLowerCase();
    ids.push(item.id);
    if (!seen.has(key)) {
      seen.add(key);
      texts.push(qText);
    }
  }

  return {
    value: texts.length > 0 ? texts.join('; ') : TBC,
    fromItemIds: ids,
  };
}

/**
 * Builds all 10 MODEL C BriefFields strictly from verified confirmed ReviewItems.
 * Preserves any previously user-edited ('edited' | 'user-added') fields when existingBrief is provided.
 */
export function buildBriefFromReview(items, projectType = 'other', existingBrief = []) {
  const confirmed = Array.isArray(items) ? items.filter(isVerifiedConfirmed) : [];

  const deliverableItems = confirmed.filter((i) => i.category === 'deliverable');
  const pagesFeaturesItems = confirmed.filter((i) => i.category === 'page' || i.category === 'feature');
  const deadlineItems = confirmed.filter((i) => i.category === 'deadline');
  const budgetItems = confirmed.filter((i) => i.category === 'budget');
  const contentOwnerItems = confirmed.filter(
    (i) => i.category === 'responsibility' || i.category === 'content'
  );
  const platformItems = confirmed.filter((i) => i.category === 'platform');
  const designItems = confirmed.filter((i) => i.category === 'design');
  const doneItems = confirmed.filter((i) => i.category === 'done-definition');
  const outOfScopeItems = confirmed.filter((i) => i.category === 'constraint');

  const derivedMap = {
    projectType:
      deliverableItems.length > 0 && projectType && projectType !== 'other'
        ? {
            value: PROJECT_TYPE_LABELS[projectType] || TBC,
            fromItemIds: deliverableItems.map((i) => i.id),
          }
        : { value: TBC, fromItemIds: [] },
    deliverables: joinConfirmedQuotes(deliverableItems),
    pagesFeatures: joinConfirmedQuotes(pagesFeaturesItems),
    deadline: joinConfirmedQuotes(deadlineItems),
    budget: joinConfirmedQuotes(budgetItems),
    contentOwner: joinConfirmedQuotes(contentOwnerItems),
    platforms: joinConfirmedQuotes(platformItems),
    designDirection: joinConfirmedQuotes(designItems),
    doneWhen: joinConfirmedQuotes(doneItems),
    outOfScope: joinConfirmedQuotes(outOfScopeItems),
  };

  return BRIEF_FIELD_DEFS.map((def) => {
    const prev = Array.isArray(existingBrief)
      ? existingBrief.find((f) => f && f.key === def.key)
      : null;

    if (prev && (prev.provenance === 'edited' || prev.provenance === 'user-added')) {
      return { ...prev };
    }

    const derived = derivedMap[def.key] || { value: TBC, fromItemIds: [] };
    return {
      key: def.key,
      label: def.label,
      value: derived.value,
      fromItemIds: derived.fromItemIds,
      ...(derived.fromItemIds.length > 0 ? { provenance: 'confirmed' } : {}),
    };
  });
}

/**
 * Builds deliverables checklist entries solely from verified confirmed deliverable/page/feature items.
 * Preserves checked states and any manually added entries from existingChecklist.
 */
export function buildChecklistFromReview(items, existingChecklist = []) {
  const confirmed = Array.isArray(items)
    ? items.filter(
        (i) => isVerifiedConfirmed(i) && ['deliverable', 'page', 'feature'].includes(i.category)
      )
    : [];

  const prevByItemId = new Map();
  const manualEntries = [];
  if (Array.isArray(existingChecklist)) {
    for (const entry of existingChecklist) {
      if (!entry) continue;
      if (entry.fromItemId) {
        prevByItemId.set(entry.fromItemId, entry);
      } else {
        manualEntries.push({ ...entry, verified: false });
      }
    }
  }

  const derived = confirmed.map((item, idx) => {
    const prev = prevByItemId.get(item.id);
    return {
      id: prev ? prev.id : `chk-${item.id}-${idx + 1}`,
      text: prev ? prev.text : `${item.summary} ("${item.quote.text}")`,
      done: prev ? Boolean(prev.done) : false,
      fromItemId: item.id,
      verified: true,
    };
  });

  return [...derived, ...manualEntries];
}

/**
 * Builds prioritised, deduplicated client questions from unclear and missing ReviewItems.
 * Preserves custom user-added questions from existingQuestions.
 */
export function buildQuestionsFromReview(items, existingQuestions = []) {
  const open = Array.isArray(items)
    ? items
        .filter((i) => i && (i.status === 'unclear' || i.status === 'missing'))
        .sort((a, b) => (a.priority || 3) - (b.priority || 3))
    : [];

  const prevByItemId = new Map();
  const customQuestions = [];
  if (Array.isArray(existingQuestions)) {
    for (const q of existingQuestions) {
      if (!q) continue;
      if (q.fromItemId) {
        prevByItemId.set(q.fromItemId, q);
      } else {
        customQuestions.push({ ...q });
      }
    }
  }

  const seen = new Set();
  const questions = [];

  for (const item of open) {
    const prev = prevByItemId.get(item.id);
    const qText = (prev ? prev.text : item.question || `Could you clarify: ${item.summary}?`).trim();
    const norm = qText.toLowerCase();
    if (!qText || seen.has(norm)) continue;
    seen.add(norm);

    questions.push({
      id: prev ? prev.id : `q-${item.id}`,
      text: qText,
      priority: item.priority === 1 || item.priority === 2 || item.priority === 3 ? item.priority : 2,
      fromItemId: item.id,
      category: item.category,
    });
  }

  for (const cq of customQuestions) {
    const norm = String(cq.text || '').trim().toLowerCase();
    if (norm && !seen.has(norm)) {
      seen.add(norm);
      questions.push(cq);
    }
  }

  return questions;
}
