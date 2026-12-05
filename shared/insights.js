/**
 * Deterministic Scope Desk Insights:
 * - Clarity Score (0-100 with itemized deductions)
 * - Decision Heatmap (clickable map of all template decisions for the project type)
 * - Mon-Sat Working-Day Deadline Reality Check (with editable holidays)
 * - Expectation Gap Cards ("Possible readings, not facts", strictly excluded from Brief)
 */

import { getTemplateDecisions, findCoveringItem } from './templates.js';

/** Default Indian public holidays (editable by the user in the UI). */
export const DEFAULT_HOLIDAYS = Object.freeze([
  '2026-01-26', // Republic Day
  '2026-03-04', // Holi
  '2026-08-15', // Independence Day
  '2026-10-02', // Gandhi Jayanti
  '2026-11-08', // Diwali
  '2026-12-25', // Christmas
  '2027-01-26', // Republic Day 2027
]);

const GAP_LIBRARY = {
  modern: {
    readingA: 'Bold dark-mode layout, subtle scroll animations, and custom typography.',
    readingB: 'Clean mobile-friendly layout using standard components without custom motion.',
    question: 'Can you share 2 websites whose "modern" look matches what you have in mind?',
  },
  simple: {
    readingA: 'Easy for customers to use, even if it has payments, order tracking, and admin tools behind the scenes.',
    readingB: 'A basic 1-3 page informational site with a simple contact form and no database.',
    question: 'Does "simple" mean informational only, or do users need accounts, payments, or an admin panel?',
  },
  clean: {
    readingA: 'Minimalist custom art direction with custom icons and editorial spacing.',
    readingB: 'Neat, uncluttered layout using a standard grid.',
    question: 'Do you have a brand colour palette or example layout you consider "clean"?',
  },
  premium: {
    readingA: 'Bespoke illustrations, high-end photography retouching, and custom micro-interactions.',
    readingB: 'Polished typography, refined colours, and balanced spacing.',
    question: 'Which brands or sites reflect the "premium" feel you want?',
  },
  quickly: {
    readingA: 'Within 2 to 4 days (rush turnaround).',
    readingB: 'Within 2 to 3 weeks once content is received.',
    question: 'What exact calendar date do you need the first version ready?',
  },
  asap: {
    readingA: 'Drop everything and deliver this week.',
    readingB: 'Start as soon as the advance and content are shared.',
    question: 'Is there a hard launch event or deadline driving "ASAP"?',
  },
  urgent: {
    readingA: 'Same-week delivery with daily check-ins.',
    readingB: 'Priority slot in your normal 2-week schedule.',
    question: 'What is your hard launch date, and are you open to a rush-delivery fee if needed?',
  },
  soon: {
    readingA: 'Within the next 5-7 days.',
    readingB: 'Sometime later this month.',
    question: 'Which specific week or date are you targeting for launch?',
  },
  jaldi: {
    readingA: '2-3 din ke andar live chahiye.',
    readingB: 'Agle 1-2 hafton mein complete ho jayega.',
    question: 'What exact calendar date do you need the final delivery?',
  },
  fast: {
    readingA: 'Sub-second page speed optimization and CDN caching.',
    readingB: 'Quick turnaround time on the build itself.',
    question: 'By "fast", do you mean quick project delivery, high page-load speed, or both?',
  },
  'user-friendly': {
    readingA: 'Guided onboarding, search filters, and accessibility compliance.',
    readingB: 'Clear navigation menu and readable buttons on mobile.',
    question: 'Who is your primary user, and what key action must they complete in under 30 seconds?',
  },
  few: {
    readingA: '4 to 6 distinct options to choose from.',
    readingB: '2 to 3 focused concepts.',
    question: 'Shall we agree on an exact number (for example, 3 options)?',
  },
  some: {
    readingA: '5-8 extra sections or variations.',
    readingB: '1-2 minor additions.',
    question: 'Can we list the exact items so nothing is left out?',
  },
  basic: {
    readingA: 'MVP with login, notifications, and settings.',
    readingB: 'Core static pages without user accounts.',
    question: 'Which exact features are mandatory for version 1, and what can wait for phase 2?',
  },
  professional: {
    readingA: 'Corporate copywriting, custom graphics, and formal tone.',
    readingB: 'Credible, well-structured layout with clear contact details.',
    question: 'Are there competitor sites in your industry that represent the "professional" standard you want?',
  },
  responsive: {
    readingA: 'Custom-crafted tablet, large desktop, and mobile layouts.',
    readingB: 'Standard mobile-friendly stacking on phones and laptops.',
    question: 'Should we test specifically on iOS/Android mobile phones and standard laptops?',
  },
  'seo-friendly': {
    readingA: 'Full keyword research, blog schema, speed tuning, and backlink setup.',
    readingB: 'Clean page titles, meta descriptions, alt tags, and sitemap.',
    question: 'Do you need technical on-page SEO tags only, or ongoing keyword content writing?',
  },
  scalable: {
    readingA: 'Cloud auto-scaling for 100,000+ concurrent users.',
    readingB: 'Clean modular code that can add new pages/features later.',
    question: 'Roughly how many users or orders per day do you expect in the first 6 months?',
  },
  best: {
    readingA: 'Award-level custom visuals and animations.',
    readingB: 'Reliable, bug-free execution within budget.',
    question: 'What single outcome would make this project a clear success for you?',
  },
};

/** Computes a transparent 0-100 clarity score and itemized deductions strictly from review data. */
export function computeClarityScore(review) {
  const items = Array.isArray(review?.items) ? review.items : [];
  const vagueTerms = Array.isArray(review?.vagueTerms) ? review.vagueTerms : [];

  let score = 100;
  const reasons = [];

  const p1Missing = items.filter((i) => i.status === 'missing' && i.priority === 1);
  const p2Missing = items.filter((i) => i.status === 'missing' && i.priority === 2);
  const unclearItems = items.filter((i) => i.status === 'unclear');

  if (p1Missing.length > 0) {
    const pen = p1Missing.length * 12;
    score -= pen;
    reasons.push(
      `-${pen} pts: ${p1Missing.length} priority-1 decision(s) missing (${p1Missing
        .map((x) => x.summary.replace(/^Missing:\s*/i, ''))
        .join(', ')})`
    );
  }
  if (p2Missing.length > 0) {
    const pen = p2Missing.length * 6;
    score -= pen;
    reasons.push(`-${pen} pts: ${p2Missing.length} priority-2 decision(s) missing`);
  }
  if (unclearItems.length > 0) {
    const pen = unclearItems.length * 5;
    score -= pen;
    reasons.push(`-${pen} pts: ${unclearItems.length} unclear point(s) needing confirmation`);
  }
  if (vagueTerms.length > 0) {
    const pen = vagueTerms.length * 3;
    score -= pen;
    reasons.push(`-${pen} pts: ${vagueTerms.length} vague term(s) detected`);
  }

  score = Math.max(0, Math.min(100, score));
  let label = 'Very vague';
  let level = 'missing';
  if (score >= 75) {
    label = 'Clear';
    level = 'confirmed';
  } else if (score >= 45) {
    label = 'Needs answers';
    level = 'unclear';
  }

  if (reasons.length === 0) {
    reasons.push('All core decisions are confirmed with verified quotes.');
  }

  return { score, label, level, reasons };
}

/** Builds a clickable Decision Heatmap for every template key of the detected projectType. */
export function buildDecisionHeatmap(review) {
  const items = Array.isArray(review?.items) ? review.items : [];
  const decisions = getTemplateDecisions(review?.projectType || 'other');

  return decisions.map((dec) => {
    const covering = findCoveringItem(dec.key, items);
    if (covering) {
      return {
        key: dec.key,
        label: dec.label,
        // A confirmed constraint is the client ruling it out, not asking for it.
        status: covering.status === 'confirmed' && covering.category === 'constraint' ? 'out of scope' : covering.status,
        itemId: covering.id,
      };
    }

    const missingMatch = items.find(
      (i) =>
        i.status === 'missing' &&
        (i.templateKey === dec.key || i.summary.toLowerCase().includes(dec.label.toLowerCase()))
    );
    return {
      key: dec.key,
      label: dec.label,
      status: 'missing',
      itemId: missingMatch ? missingMatch.id : null,
    };
  });
}

/** Creates a local Date only if year/monthIndex/day do not roll over (e.g. rejects 32 Jan or 99/99). */
function makeValidLocalDate(year, monthIndex, day) {
  if (!Number.isInteger(year) || !Number.isInteger(monthIndex) || !Number.isInteger(day)) return null;
  if (monthIndex < 0 || monthIndex > 11 || day < 1 || day > 31) return null;
  const d = new Date(year, monthIndex, day);
  if (d.getFullYear() !== year || d.getMonth() !== monthIndex || d.getDate() !== day) {
    return null;
  }
  return d;
}

/** Formats a local Date as YYYY-MM-DD without UTC timezone shift. */
function formatLocalIsoDate(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** Parses a confirmed date string ("20 January", "15/01", "2026-01-20") relative to refDate. */
export function parseTargetDate(dateStr, refDate = new Date()) {
  if (typeof dateStr !== 'string' || !dateStr.trim()) return null;
  const ref = new Date(refDate);
  ref.setHours(0, 0, 0, 0);
  const clean = dateStr.trim();

  // ISO YYYY-MM-DD
  const iso = clean.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (iso) {
    return makeValidLocalDate(Number(iso[1]), Number(iso[2]) - 1, Number(iso[3]));
  }

  // DD/MM or DD/MM/YYYY
  const dmy = clean.match(/^(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?$/);
  if (dmy) {
    const d = Number(dmy[1]);
    const m = Number(dmy[2]) - 1;
    let y = dmy[3] ? Number(dmy[3]) : ref.getFullYear();
    if (y < 100) y += 2000;
    let candidate = makeValidLocalDate(y, m, d);
    if (!candidate) return null;
    if (!dmy[3] && candidate < ref) {
      candidate = makeValidLocalDate(y + 1, m, d);
    }
    return candidate;
  }

  // "20 January" or "January 20"
  const months = {
    jan: 0, january: 0, feb: 1, february: 1, mar: 2, march: 2,
    apr: 3, april: 3, may: 4, jun: 5, june: 5, jul: 6, july: 6,
    aug: 7, august: 7, sep: 8, sept: 8, september: 8,
    oct: 9, october: 9, nov: 10, november: 10, dec: 11, december: 11,
  };
  const m1 = clean.match(/^(\d{1,2})\s+([a-zA-Z]+)(?:\s+(\d{4}))?$/);
  const m2 = clean.match(/^([a-zA-Z]+)\s+(\d{1,2})(?:,?\s+(\d{4}))?$/);
  let day;
  let monName;
  let yearStr;

  if (m1 && months[m1[2].toLowerCase()] !== undefined) {
    day = Number(m1[1]);
    monName = m1[2].toLowerCase();
    yearStr = m1[3];
  } else if (m2 && months[m2[1].toLowerCase()] !== undefined) {
    day = Number(m2[2]);
    monName = m2[1].toLowerCase();
    yearStr = m2[3];
  }

  if (day !== undefined) {
    const y = yearStr ? Number(yearStr) : ref.getFullYear();
    let candidate = makeValidLocalDate(y, months[monName], day);
    if (!candidate) return null;
    if (!yearStr && candidate < ref) {
      candidate = makeValidLocalDate(y + 1, months[monName], day);
    }
    return candidate;
  }

  return null;
}

/** Counts Mon-Sat working days between startDate (exclusive) and endDate (inclusive), excluding Sundays & holidays. */
export function countWorkingDays(startDate, endDate, holidaysList = DEFAULT_HOLIDAYS) {
  const start = new Date(startDate);
  start.setHours(0, 0, 0, 0);
  const end = new Date(endDate);
  end.setHours(0, 0, 0, 0);
  if (end <= start) return 0;

  const holidaySet = new Set((holidaysList || []).map((h) => String(h).trim()));
  let count = 0;
  const cur = new Date(start);

  while (cur < end) {
    cur.setDate(cur.getDate() + 1);
    const dayOfWeek = cur.getDay(); // 0 = Sunday
    const iso = `${cur.getFullYear()}-${String(cur.getMonth() + 1).padStart(2, '0')}-${String(
      cur.getDate()
    ).padStart(2, '0')}`;
    if (dayOfWeek !== 0 && !holidaySet.has(iso)) {
      count += 1;
    }
  }
  return count;
}

/** Evaluates deadline feasibility against confirmed deliverables and open priority-1 decisions. */
export function checkDeadlineReality(review, holidaysList = DEFAULT_HOLIDAYS, refDate = new Date()) {
  const items = Array.isArray(review?.items) ? review.items : [];
  const confirmedDeadline = items.find(
    (i) => i.category === 'deadline' && i.status === 'confirmed' && i.verified && i.quote
  );
  const unclearDeadline = items.find((i) => i.category === 'deadline' && i.status === 'unclear');

  if (!confirmedDeadline) {
    if (unclearDeadline) {
      return {
        status: 'relative',
        headline: 'Confirm the exact date first',
        detail: `Request says "${
          unclearDeadline.quote ? unclearDeadline.quote.text : unclearDeadline.summary
        }", which cannot be scheduled until an exact calendar date is agreed.`,
      };
    }
    return {
      status: 'none',
      headline: 'No deadline specified yet',
      detail: 'Ask for the target launch date before committing to turnaround times.',
    };
  }

  const target = parseTargetDate(confirmedDeadline.quote.text, refDate);
  if (!target) {
    return {
      status: 'relative',
      headline: 'Confirm the exact date first',
      detail: `Could not parse "${confirmedDeadline.quote.text}" into a calendar date.`,
    };
  }

  // Beyond ~5 years the answer is "healthy" anyway; skip walking millions of days ("31 December 9999").
  const FIVE_YEARS_MS = 5 * 366 * 24 * 60 * 60 * 1000;
  const workingDays =
    target - new Date(refDate) > FIVE_YEARS_MS
      ? Math.round((target - new Date(refDate)) / 86_400_000 * 6 / 7)
      : countWorkingDays(refDate, target, holidaysList);
  const confirmedDeliverables = items.filter(
    (i) => i.status === 'confirmed' && i.verified && ['deliverable', 'page', 'feature'].includes(i.category)
  ).length;
  const openP1 = items.filter((i) => i.status !== 'confirmed' && i.priority === 1).length;
  const scopeUnits = Math.max(1, confirmedDeliverables + openP1);
  const daysPerUnit = workingDays / scopeUnits;
  const tight = daysPerUnit < 2;

  return {
    status: tight ? 'tight' : 'healthy',
    targetDate: formatLocalIsoDate(target),
    workingDays,
    scopeUnits,
    daysPerUnit: Number(daysPerUnit.toFixed(1)),
    headline: tight
      ? `Tight deadline: ${workingDays} working day(s) for ${scopeUnits} scope item(s)`
      : `${workingDays} working day(s) available (${daysPerUnit.toFixed(1)} days per core item)`,
    detail: `${workingDays} Mon-Sat working days (excluding Sundays & listed holidays) across ${confirmedDeliverables} confirmed deliverable(s) + ${openP1} unsettled priority-1 decision(s).`,
  };
}

/** Returns contrasting possible readings and a clarifying question for a vague term. */
export function getGapForTerm(term) {
  const safe = String(term || '').trim();
  const lower = safe.toLowerCase();

  if (lower.startsWith('like ')) {
    const brand = safe.slice(5).trim();
    return {
      readingA: `Full marketplace/ordering workflow, live tracking, and backend like ${brand}.`,
      readingB: `Just the visual layout inspiration of ${brand} for a small catalog.`,
      question: `When you say "${safe}", do you mean only the visual style or full ordering/tracking features?`,
    };
  }

  if (GAP_LIBRARY[lower]) {
    return GAP_LIBRARY[lower];
  }

  return {
    readingA: `A comprehensive, custom-built interpretation of "${safe}".`,
    readingB: `A lightweight, standard implementation of "${safe}".`,
    question: `Could you share a concrete example of what "${safe}" looks like to you?`,
  };
}

/** Builds Expectation Gap Cards from vagueTerms, explicitly stamped "Possible readings, not facts". */
export function buildGapCards(vagueTerms) {
  if (!Array.isArray(vagueTerms)) return [];
  const seen = new Set();
  const cards = [];

  vagueTerms.forEach((vt, idx) => {
    const key = String(vt.term || '').toLowerCase();
    if (!key || seen.has(key)) return;
    seen.add(key);
    const entry = getGapForTerm(vt.term);
    cards.push({
      id: `gap-${idx + 1}-${key.replace(/\s+/g, '-')}`,
      term: vt.term,
      readingA: entry.readingA,
      readingB: entry.readingB,
      question: entry.question,
      disclaimer: 'Possible readings, not facts',
    });
  });

  return cards;
}
