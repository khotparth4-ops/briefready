/**
 * BriefReady v2 Shared Data Model (MODEL C types in pure JS + JSDoc)
 * Zero external dependencies. Used by server/, api/, and client/.
 */

/**
 * @typedef {'confirmed' | 'unclear' | 'missing'} Status
 *
 * @typedef {'deliverable' | 'feature' | 'page' | 'content' | 'deadline' | 'budget'
 *   | 'platform' | 'design' | 'responsibility' | 'constraint' | 'done-definition' | 'other'} Category
 *
 * @typedef {'website' | 'mobile-app' | 'logo-branding' | 'video' | 'content-writing' | 'other'} ProjectType
 *
 * @typedef {{ text: string, start: number, end: number }} Quote
 *
 * @typedef {{
 *   id: string,
 *   category: Category,
 *   status: Status,
 *   summary: string,
 *   quote?: Quote,
 *   reason?: string,
 *   question?: string,
 *   priority: 1 | 2 | 3,
 *   source: 'llm' | 'rules' | 'template',
 *   verified: boolean,
 *   templateKey?: string,
 * }} ReviewItem
 *
 * @typedef {{ term: string, start: number, end: number, why: string }} VagueTerm
 *
 * @typedef {{
 *   id: string,
 *   phrase: string,
 *   start: number,
 *   end: number,
 *   label: string,
 *   risk: string,
 *   counterReply: string,
 * }} RedFlag
 *
 * @typedef {'projectType' | 'deliverables' | 'pagesFeatures' | 'deadline' | 'budget'
 *   | 'contentOwner' | 'platforms' | 'designDirection' | 'doneWhen' | 'outOfScope'} BriefFieldKey
 *
 * @typedef {{
 *   key: BriefFieldKey,
 *   label: string,
 *   value: string,
 *   fromItemIds: string[],
 *   provenance?: 'confirmed' | 'edited' | 'user-added',
 * }} BriefField
 *
 * @typedef {{
 *   id: string,
 *   text: string,
 *   done: boolean,
 *   fromItemId?: string,
 *   verified: boolean,
 * }} ChecklistEntry
 *
 * @typedef {{
 *   id: string,
 *   text: string,
 *   priority: 1 | 2 | 3,
 *   fromItemId?: string,
 *   category?: Category,
 * }} ClientQuestion
 *
 * @typedef {{
 *   original: string,
 *   projectType: ProjectType,
 *   items: ReviewItem[],
 *   vagueTerms: VagueTerm[],
 *   redFlags: RedFlag[],
 *   brief: BriefField[],
 *   checklist: ChecklistEntry[],
 *   questions: ClientQuestion[],
 *   mode: 'ai' | 'rules-only',
 *   createdAt: string,
 * }} Review
 *
 * @typedef {{
 *   key: string,
 *   category: Category,
 *   label: string,
 *   priority: 1 | 2 | 3,
 *   reason: string,
 *   question: string,
 * }} TemplateDecision
 */

/** Sentinel text for any brief field without a verified confirmed item. */
export const TBC = 'To be confirmed';

/** Valid ReviewItem statuses. */
export const STATUSES = Object.freeze(['confirmed', 'unclear', 'missing']);

/** Valid ReviewItem categories. */
export const CATEGORIES = Object.freeze([
  'deliverable',
  'feature',
  'page',
  'content',
  'deadline',
  'budget',
  'platform',
  'design',
  'responsibility',
  'constraint',
  'done-definition',
  'other',
]);

/** Valid ProjectType identifiers. */
export const PROJECT_TYPES = Object.freeze([
  'website',
  'mobile-app',
  'logo-branding',
  'video',
  'content-writing',
  'other',
]);

/** Human-readable display labels for each ProjectType. */
export const PROJECT_TYPE_LABELS = Object.freeze({
  website: 'Website',
  'mobile-app': 'Mobile App',
  'logo-branding': 'Logo & Branding',
  video: 'Video Production',
  'content-writing': 'Content Writing',
  other: TBC,
});

/** Ordered 10-field MODEL C brief schema definitions. */
export const BRIEF_FIELD_DEFS = Object.freeze([
  { key: 'projectType', label: 'Project type' },
  { key: 'deliverables', label: 'Deliverables' },
  { key: 'pagesFeatures', label: 'Pages / features' },
  { key: 'deadline', label: 'Deadline' },
  { key: 'budget', label: 'Budget' },
  { key: 'contentOwner', label: 'Content provided by' },
  { key: 'platforms', label: 'Platforms' },
  { key: 'designDirection', label: 'Design direction' },
  { key: 'doneWhen', label: 'Done when' },
  { key: 'outOfScope', label: 'Out of scope' },
]);

/** Validates whether a value is a known Category. */
export function isValidCategory(value) {
  return typeof value === 'string' && CATEGORIES.includes(value);
}

/** Validates whether a value is a known ProjectType. */
export function isValidProjectType(value) {
  return typeof value === 'string' && PROJECT_TYPES.includes(value);
}
