/**
 * BriefReady v2 Shared Core Engine — zero-dependency ESM barrel.
 * Imported by server/, api/, and client/.
 */

export * from './types.js';
export * from './pii.js';
export * from './verify.js';
export * from './redFlags.js';
export * from './rules.js';
export * from './templates.js';
export * from './brief.js';
export * from './merge.js';
export * from './insights.js';
export * from './export.js';
export * from './samples.js';

import { runRulesEngine } from './rules.js';
import { mergeReview } from './merge.js';

/** Runs a complete offline rules-only Review (rules + templates + deterministic brief/checklist/questions). */
export function runRulesOnlyReview(original) {
  const safeOriginal = typeof original === 'string' ? original : '';
  const rulesResult = runRulesEngine(safeOriginal);
  return mergeReview({
    original: safeOriginal,
    rulesResult,
    llmResult: null,
    mode: 'rules-only',
  });
}
