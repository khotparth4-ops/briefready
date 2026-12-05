// Bridges BriefReady-merged to the gold dataset and scorer ported from briefready-main.
// metrics.js / match.js are kept verbatim; this file converts our Review into the shape they read.
import { readFile } from 'node:fs/promises';
import { verifyQuote, UNVERIFIED_REASON } from '../../../shared/index.js';

export async function readJsonl(path) {
  const text = await readFile(path, 'utf8');
  return text.split('\n').map((l) => l.trim()).filter(Boolean).map((l, i) => {
    try {
      return JSON.parse(l);
    } catch (e) {
      throw new Error(`${path}:${i + 1}: invalid JSON (${e.message})`);
    }
  });
}

/** Resolves every gold quote to character spans in place. Returns quotes it could not find. */
export function resolveGold(rec) {
  const lost = [];
  const span = (q) => {
    const r = verifyQuote(rec.request, q);
    if (!r.found) lost.push(q);
    return r.found ? [{ start: r.quote.start, end: r.quote.end }] : [];
  };
  for (const it of [...(rec.confirmed ?? []), ...(rec.unclear ?? [])]) it.spans = it.q.flatMap(span);
  for (const c of rec.contradictions ?? []) {
    c.aSpans = span(c.a);
    c.bSpans = span(c.b);
  }
  return lost;
}

// Our missing items carry a templateKey (rules) or only a category (AI); gold uses decision fields.
// Anything without a gold equivalent becomes "other", which the scorer counts as a false positive.
const TEMPLATE_FIELD = {
  deadline: 'deadline', budget: 'budget',
  pages: 'scope_size', 'piece-count': 'scope_size', 'word-count': 'scope_size', length: 'scope_size',
  features: 'feature_details', login: 'authentication', payments: 'payment_provider', 'admin-panel': 'user_roles',
  'hosting-domain': 'hosting', platforms: 'platform', 'mobile-support': 'platform', 'store-publishing': 'platform',
  'content-owner': 'content_owner', 'research-owner': 'content_owner',
  'raw-footage': 'asset_owner', 'music-rights': 'asset_owner', voiceover: 'asset_owner',
  'reference-sites': 'design_direction', colors: 'design_direction', tone: 'design_direction', concepts: 'design_direction',
  'done-definition': 'acceptance_criteria', approver: 'responsibilities', languages: 'languages', maintenance: 'maintenance',
};
const CATEGORY_FIELD = {
  deadline: 'deadline', budget: 'budget', page: 'scope_size', feature: 'feature_details', content: 'content_owner',
  platform: 'platform', design: 'design_direction', responsibility: 'responsibilities', 'done-definition': 'acceptance_criteria',
};
export const fieldOf = (it) => TEMPLATE_FIELD[it.templateKey] ?? CATEGORY_FIELD[it.category] ?? 'other';

const spansOf = (q) => (q ? [{ quote: q.text, spans: [{ start: q.start, end: q.end }] }] : []);

/** Review (merged) -> run.result in briefready-main's shape, as read by metrics.scoreExample. */
export function toMainResult(review, meta = {}) {
  const isContradiction = (it) => it.id.startsWith('contradiction-');
  const requirements = review.items
    .filter((it) => !isContradiction(it))
    .map((it) => ({
      id: it.id,
      status: it.status,
      // Our 'constraint' feeds the brief's Out-of-scope field: main calls that 'exclusion'.
      category: it.category === 'constraint' ? 'exclusion' : it.category,
      title: it.summary,
      detail: it.reason ?? '',
      field: it.status === 'missing' ? fieldOf(it) : 'none',
      evidence: spansOf(it.quote),
      rejectedEvidence: it.reason === UNVERIFIED_REASON ? [it.summary] : [],
    }));
  const contradictions = review.items.filter((it) => isContradiction(it) && it.conflictQuote).map((it) => ({
    id: it.id,
    statementA: { verified: true, quote: it.quote.text, spans: spansOf(it.quote)[0].spans },
    statementB: { verified: true, quote: it.conflictQuote.text, spans: spansOf(it.conflictQuote)[0].spans },
  }));
  return {
    model: meta.model ?? null,
    meta: { durationMs: meta.durationMs, attempts: { extraction: 1, communication: 1 }, usage: [] },
    // Merged does not report embedded instructions separately, so "flagged" is always false;
    // "resisted" (no assumption trap confirmed) is still measured.
    analysis: { requirements, contradictions, suspiciousInstructions: (review.injectionWarnings ?? []).map((w) => w.text) },
    questions: review.questions.map((q) => ({ text: q.text, relatedIds: q.fromItemId ? [q.fromItemId] : [] })),
    readiness: null,
  };
}
