/**
 * Hardened deterministic Rules Engine (English + Hindi + Hinglish).
 * Zero external dependencies. Extracts verified facts, vague terms, and red flags
 * with exact character offsets into the original text.
 */

import { detectRedFlags } from './redFlags.js';

const VAGUE_ENTRIES = Object.freeze([
  { pattern: /\bmodern\b/gi, why: '"Modern" means minimalist typography to one client and heavy animations to another.' },
  { pattern: /\bsimple\b/gi, why: '"Simple" hides backend needs like login, admin dashboards, or payment flows.' },
  { pattern: /\bclean\b/gi, why: '"Clean" is subjective without visual references or spacing examples.' },
  { pattern: /\bpremium\b/gi, why: '"Premium" can mean luxury serif styling, custom photography, or bespoke motion.' },
  { pattern: /\bnice\b/gi, why: '"Nice" gives no measurable aesthetic or functional criteria.' },
  { pattern: /\battractive\b/gi, why: '"Attractive" depends on target audience and brand style.' },
  { pattern: /\buser[\s-]friendly\b/gi, why: '"User-friendly" does not specify accessibility, onboarding, or target devices.' },
  { pattern: /\bfast\b/gi, why: '"Fast" could refer to delivery timeline or page load speed.' },
  { pattern: /\bquickly\b/gi, why: '"Quickly" has no calendar date — could mean 2 days or 3 weeks.' },
  { pattern: /\basap\b/gi, why: '"ASAP" creates unspoken urgency without an agreed deadline.' },
  { pattern: /\burgent\b/gi, why: '"Urgent" does not clarify launch date or rush-fee expectations.' },
  { pattern: /\bsoon\b/gi, why: '"Soon" is open-ended and delays scheduling.' },
  { pattern: /\bjaldi\b/gi, why: '"Jaldi" (Hinglish for quickly) does not define an exact delivery date.' },
  { pattern: /\bekdum\b/gi, why: '"Ekdum" is an intensifier without concrete acceptance criteria.' },
  { pattern: /\bbest\b/gi, why: '"Best" has no objective benchmark for sign-off.' },
  { pattern: /\bfew\b/gi, why: '"Few" is an uncounted number (2? 3? 5?) that affects pricing.' },
  { pattern: /\bsome\b/gi, why: '"Some" leaves quantity and scope unbounded.' },
  { pattern: /\betc\.?(?=\s|$|[,;!?])/gi, why: '"Etc." leaves extra pages or features open to interpretation.' },
  { pattern: /\bbasic\b/gi, why: '"Basic" often omits essential workflows like password reset or mobile layout.' },
  { pattern: /\bprofessional\b/gi, why: '"Professional" varies across industries and budgets.' },
  { pattern: /\bresponsive\b/gi, why: '"Responsive" is unclear unless target breakpoints (mobile, tablet, desktop) are named.' },
  { pattern: /\bseo[\s-]friendly\b/gi, why: '"SEO-friendly" could mean basic meta tags or full keyword strategy and schema.' },
  { pattern: /\bscalable\b/gi, why: '"Scalable" requires knowing expected user traffic and growth targets.' },
]);

const KNOWN_BRANDS_RE =
  /\blike\s+(?:amazon|swiggy|zomato|flipkart|uber(?:\s+eats)?|instagram|netflix|airbnb|shopify|ola|blinkit|zepto|whatsapp|youtube|spotify|canva|notion|stripe|apple|nike|dunzo|bigbasket|meesho|nykaa|myntra)\b/gi;

const CAPITALIZED_LIKE_BRAND_RE = /\blike\s+([A-Z][a-zA-Z0-9-]{1,20})\b/g;

const LIKE_STOPWORDS = new Set([
  'a', 'an', 'the', 'to', 'this', 'that', 'these', 'those', 'it', 'you', 'we', 'our', 'my',
  'your', 'some', 'few', 'more', 'most', 'very', 'really', 'just', 'home', 'menu', 'about',
  'gallery', 'contact', 'login', 'pricing', 'services', 'blog', 'cart', 'checkout', 'faq',
  'pages', 'features', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday',
]);

const LIKE_WHY =
  'Referencing a large brand or platform leaves unclear whether they want just the visual look or full infrastructure.';

const VAGUE_QUESTIONS = {
  modern: 'Can you share 2 websites whose "modern" look matches what you have in mind?',
  simple: 'Does "simple" mean informational only, or do users need accounts, payments, or an admin panel?',
  clean: 'Do you have a brand colour palette or example layout you consider "clean"?',
  premium: 'Which brands or sites reflect the "premium" feel you want?',
  quickly: 'What exact calendar date do you need the first version ready?',
  asap: 'Is there a hard launch event or deadline driving "ASAP"?',
  urgent: 'What is your hard launch date, and are you open to a rush-delivery fee if needed?',
  soon: 'Which specific week or date are you targeting for launch?',
  jaldi: 'What exact calendar date do you need the final delivery?',
  fast: 'By "fast", do you mean quick project delivery, high page-load speed, or both?',
  few: 'Shall we agree on an exact number (for example, 3 options)?',
  some: 'Can we list the exact items so nothing is left out?',
  basic: 'Which exact features are mandatory for version 1, and what can wait for phase 2?',
  professional: 'Are there competitor sites in your industry that represent the "professional" standard you want?',
  responsive: 'Should we test specifically on iOS/Android mobile phones and standard laptops?',
  'seo-friendly': 'Do you need technical on-page SEO tags only, or ongoing keyword content writing?',
  scalable: 'Roughly how many users or orders per day do you expect in the first 6 months?',
};

/** Detects project type with fixed priority (website/web app before logo-branding and mobile-app). */
export function detectProjectType(text) {
  if (typeof text !== 'string' || !text.trim()) return 'other';
  const lower = text.toLowerCase();

  if (/\b(website|web\s*site|web\s*app|landing\s+page|webpage|shopify|wordpress|ecommerce|e-commerce)\b/.test(lower)) {
    return 'website';
  }
  if (/\b(mobile\s+app|android\s+app|ios\s+app|flutter\s+app|react\s+native|play\s+store|app\s+store|\bapp\b)\b/.test(lower)) {
    return 'mobile-app';
  }
  if (/\b(logo|brand\s+identity|branding|mascot|monogram|brand\s+guidelines)\b/.test(lower)) {
    return 'logo-branding';
  }
  if (/\b(video|reels?|youtube|video\s+editing|animation|motion\s+graphics|commercial\s+shoot)\b/.test(lower)) {
    return 'video';
  }
  if (/\b(blog\s+posts?|articles?|copywriting|content\s+writing|scriptwriting|website\s+copy|captions)\b/.test(lower)) {
    return 'content-writing';
  }
  if (/\b\d+\s*[- ]?pages?\b/.test(lower)) {
    return 'website';
  }
  return 'other';
}

/** Detects vague terms (English, Hindi, Hinglish, and "like <Brand>") with exact start/end offsets. */
export function detectVagueTerms(text) {
  if (typeof text !== 'string' || !text) return [];
  const rawMatches = [];

  for (const entry of VAGUE_ENTRIES) {
    const re = new RegExp(entry.pattern.source, entry.pattern.flags);
    let m;
    while ((m = re.exec(text)) !== null) {
      rawMatches.push({
        term: m[0],
        start: m.index,
        end: m.index + m[0].length,
        why: entry.why,
      });
    }
  }

  // Case-insensitive known brands ("like swiggy", "like Amazon")
  const knownRe = new RegExp(KNOWN_BRANDS_RE.source, KNOWN_BRANDS_RE.flags);
  let km;
  while ((km = knownRe.exec(text)) !== null) {
    rawMatches.push({
      term: km[0],
      start: km.index,
      end: km.index + km[0].length,
      why: LIKE_WHY,
    });
  }

  // Other capitalized brand names ("like Linear", "like Notion")
  const capRe = new RegExp(CAPITALIZED_LIKE_BRAND_RE.source, CAPITALIZED_LIKE_BRAND_RE.flags);
  let cm;
  while ((cm = capRe.exec(text)) !== null) {
    if (LIKE_STOPWORDS.has(cm[1].toLowerCase())) continue;
    const beforeLike = text.slice(Math.max(0, cm.index - 12), cm.index);
    if (/(?:would|'d|will|might|may|should)\s+$/i.test(beforeLike)) continue;
    rawMatches.push({
      term: cm[0],
      start: cm.index,
      end: cm.index + cm[0].length,
      why: LIKE_WHY,
    });
  }

  // Sort by start offset, then longer match first, and deduplicate overlapping spans
  rawMatches.sort((a, b) => a.start - b.start || b.end - a.end);
  const deduped = [];
  for (const item of rawMatches) {
    const overlaps = deduped.some((prev) => item.start < prev.end && item.end > prev.start);
    if (!overlaps) {
      deduped.push(item);
    }
  }
  return deduped;
}

/** Trims a clause match cleanly so it never swallows a trailing vague phrase ("...and make it modern"). */
function trimClause(text, start, end, vagueTerms) {
  let slice = text.slice(start, end);

  // Stop before trailing directive conjunctions like "and make it ...", "and keep it ..."
  const stopRe = /\s+(?:and|but)\s+(?:make|keep|ensure|it\s+should|we\s+will|you\s+will)\b/i;
  const stopMatch = slice.match(stopRe);
  if (stopMatch && stopMatch.index > 0) {
    end = start + stopMatch.index;
    slice = text.slice(start, end);
  }

  // Also ensure no vague term sits inside the tail of a confirmed clause
  for (const vt of vagueTerms) {
    if (vt.start >= start && vt.start < end) {
      const before = text.slice(start, vt.start);
      const cutIdx = before.search(/(?:,\s*|\s+(?:and|with)\s+|\s+)$/);
      if (cutIdx > 3) {
        end = start + cutIdx;
        slice = text.slice(start, end);
      }
      break;
    }
  }

  // Trim trailing punctuation/whitespace while keeping accurate end offset
  const trimmedRight = slice.replace(/[\s,;:]+$/, '');
  const trimmedLeftLen = trimmedRight.length - trimmedRight.trimStart().length;
  const finalStart = start + trimmedLeftLen;
  const finalEnd = start + trimmedRight.length;
  return { start: finalStart, end: finalEnd, text: text.slice(finalStart, finalEnd) };
}

/** Runs the full deterministic rules engine and returns projectType, verified items, vagueTerms, and redFlags. */
export function runRulesEngine(text) {
  const safeText = typeof text === 'string' ? text : '';
  const vagueTerms = detectVagueTerms(safeText);
  const redFlags = detectRedFlags(safeText);
  const projectType = detectProjectType(safeText);
  const items = [];
  let seq = 1;
  const nextId = () => `rule-${seq++}`;

  // 1. Core deliverable mention (matches projectType first so "website with a logo" confirms "website")
  const typePatterns = {
    website: /\b(website|web\s*site|web\s*app|landing\s+page|webpage|shopify\s+store|wordpress\s+site)\b/i,
    'mobile-app': /\b(mobile\s+app|android\s+app|ios\s+app|app)\b/i,
    'logo-branding': /\b(logo|brand\s+identity|branding)\b/i,
    video: /\b(video|reels?|animation)\b/i,
    'content-writing': /\b(blog\s+posts?|articles?|copywriting|content\s+writing)\b/i,
    other: /\b(website|web\s*site|web\s*app|landing\s+page|mobile\s+app|app|logo|branding|video|reels?|articles?|blog\s+posts?|copywriting)\b/i,
  };
  const typeLabels = {
    website: 'A website is requested',
    'mobile-app': 'A mobile application is requested',
    'logo-branding': 'A logo / brand identity is requested',
    video: 'A video deliverable is requested',
    'content-writing': 'Written content is requested',
    other: 'Project deliverable mentioned',
  };

  const primaryRe = typePatterns[projectType] || typePatterns.other;
  const typeMatch = safeText.match(primaryRe);
  if (typeMatch) {
    items.push({
      id: nextId(),
      category: 'deliverable',
      status: 'confirmed',
      summary: typeLabels[projectType] || `Deliverable: ${typeMatch[0]}`,
      quote: {
        text: typeMatch[0],
        start: typeMatch.index,
        end: typeMatch.index + typeMatch[0].length,
      },
      priority: 1,
      source: 'rules',
      verified: true,
    });
  }

  // 2. Specific dates (Confirmed) vs Relative dates (Unclear)
  const monthMap = {
    jan: 0, january: 0, feb: 1, february: 1, mar: 2, march: 2,
    apr: 3, april: 3, may: 4, jun: 5, june: 5, jul: 6, july: 6,
    aug: 7, august: 7, sep: 8, sept: 8, september: 8,
    oct: 9, october: 9, nov: 10, november: 10, dec: 11, december: 11,
  };
  const isValidCalendarDay = (year, monthIdx, day) => {
    if (monthIdx < 0 || monthIdx > 11 || day < 1 || day > 31) return false;
    const d = new Date(year, monthIdx, day);
    return d.getFullYear() === year && d.getMonth() === monthIdx && d.getDate() === day;
  };
  const specificDateRe =
    /\b(\d{1,2}\s+(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:t(?:ember)?)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)(?:\s+\d{4})?|(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:t(?:ember)?)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\s+\d{1,2}(?:,?\s+\d{4})?|\d{1,2}\/\d{1,2}(?:\/\d{2,4})?|\d{4}-\d{2}-\d{2})\b/gi;
  let dm;
  while ((dm = specificDateRe.exec(safeText)) !== null) {
    const rawDate = dm[0];
    const afterDate = safeText.slice(dm.index + rawDate.length, dm.index + rawDate.length + 25);

    // Validate ISO YYYY-MM-DD
    const isoM = rawDate.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (isoM) {
      if (!isValidCalendarDay(Number(isoM[1]), Number(isoM[2]) - 1, Number(isoM[3]))) continue;
    }

    // Validate DD/MM or DD/MM/YYYY and reject ratios like "24/7", "50/50", "3/4 pages"
    const dmyM = rawDate.match(/^(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?$/);
    if (dmyM) {
      const day = Number(dmyM[1]);
      const month = Number(dmyM[2]);
      if (day < 1 || day > 31 || month < 1 || month > 12) continue;
      if (!dmyM[3]) {
        if (day === 24 && month === 7) continue;
        if (/^\s+(?:pages?|screens?|options?|concepts?|videos?|articles?|hours?|days?|weeks?|months?|support|split|share|ratio|of|users?|items?)\b/i.test(afterDate)) {
          continue;
        }
      }
      const yr = dmyM[3] ? (Number(dmyM[3]) < 100 ? 2000 + Number(dmyM[3]) : Number(dmyM[3])) : 2024;
      if (!isValidCalendarDay(yr, month - 1, day)) continue;
    }

    // Validate "D Month" / "Month D" and reject modal verb "2 may be good"
    const dMonM = rawDate.match(/^(\d{1,2})\s+([a-zA-Z]+)(?:\s+(\d{4}))?$/);
    if (dMonM) {
      const day = Number(dMonM[1]);
      const monToken = dMonM[2];
      const monIdx = monthMap[monToken.toLowerCase()];
      const yr = dMonM[3] ? Number(dMonM[3]) : 2024;
      if (monIdx === undefined || !isValidCalendarDay(yr, monIdx, day)) continue;
      if (monToken === 'may') {
        if (/^\s+(?:be|have|not|need|also|still|want|require|take|work|help|change|add|include|seem|look|get|go)\b/i.test(afterDate)) {
          continue;
        }
      }
    }
    const monDM = rawDate.match(/^([a-zA-Z]+)\s+(\d{1,2})(?:,?\s+(\d{4}))?$/);
    if (monDM) {
      const monIdx = monthMap[monDM[1].toLowerCase()];
      const day = Number(monDM[2]);
      const yr = monDM[3] ? Number(monDM[3]) : 2024;
      if (monIdx === undefined || !isValidCalendarDay(yr, monIdx, day)) continue;
    }

    items.push({
      id: nextId(),
      category: 'deadline',
      status: 'confirmed',
      summary: `Target date: ${rawDate}`,
      quote: { text: rawDate, start: dm.index, end: dm.index + rawDate.length },
      priority: 1,
      source: 'rules',
      verified: true,
      templateKey: 'deadline',
    });
  }

  const relDateRe =
    /\b(by\s+(?:Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday)|next\s+(?:week|month)|this\s+(?:week|month|weekend)|end\s+of\s+(?:the\s+)?(?:week|month)|tomorrow|kal|agle\s+hafte)\b/gi;
  let rm;
  while ((rm = relDateRe.exec(safeText)) !== null) {
    items.push({
      id: nextId(),
      category: 'deadline',
      status: 'unclear',
      summary: `Relative deadline mentioned (${rm[0]})`,
      quote: { text: rm[0], start: rm.index, end: rm.index + rm[0].length },
      reason: `Relative timeframe ("${rm[0]}") — exact calendar date is not settled.`,
      question: 'What exact calendar date do you need the final delivery?',
      priority: 1,
      source: 'rules',
      verified: true,
      templateKey: 'deadline',
    });
  }

  // 3. Budget / Money (requires currency symbol/code, "budget" context, or lakh/crore; never matches "50k users")
  const moneyPatterns = [
    /(?:budget\s*(?:is|of|:|-)?\s*)?(?:₹|Rs\.?|INR|\$|USD|€|£)\s*\d[\d,]*(?:\.\d+)?(?:\s*(?:k|lakh|lakhs|cr|crore))?\b/gi,
    /\bbudget\s*(?:is|of|:|-)?\s*\d[\d,]*(?:\.\d+)?(?:\s*(?:k|lakh|lakhs|cr|crore))?\b/gi,
    /\b\d+(?:\.\d+)?\s*(?:lakh|lakhs|crore)\b/gi,
  ];
  const moneySpans = [];
  for (const mp of moneyPatterns) {
    const re = new RegExp(mp.source, mp.flags);
    let mm;
    while ((mm = re.exec(safeText)) !== null) {
      const mStart = mm.index;
      const mEnd = mm.index + mm[0].length;
      const overlaps = moneySpans.some(([s, e]) => mStart < e && mEnd > s);
      if (overlaps) continue;
      moneySpans.push([mStart, mEnd]);
      items.push({
        id: nextId(),
        category: 'budget',
        status: 'confirmed',
        summary: `Budget stated: ${mm[0].trim()}`,
        quote: { text: mm[0], start: mStart, end: mEnd },
        priority: 1,
        source: 'rules',
        verified: true,
        templateKey: 'budget',
      });
    }
  }

  // 4. Counts: Ranges (Unclear) vs Exact counts (Confirmed)
  const rangeCountRe = /\b(\d+\s*(?:[-–]|to)\s*\d+)\s+(pages?|options?|concepts?|screens?|videos?|articles?)\b/gi;
  const countSpans = [];
  let rcm;
  while ((rcm = rangeCountRe.exec(safeText)) !== null) {
    const start = rcm.index;
    const end = rcm.index + rcm[0].length;
    countSpans.push([start, end]);
    const unit = rcm[2].toLowerCase();
    const parts = rcm[1].split(/[-–]|to/i).map((p) => p.trim());
    items.push({
      id: nextId(),
      category: unit.startsWith('page') ? 'page' : 'deliverable',
      status: 'unclear',
      summary: `Approximate count: ${rcm[0]}`,
      quote: { text: rcm[0], start, end },
      reason: `A range ("${rcm[0]}") leaves exact scope and pricing open.`,
      question: `Should we lock the exact number of ${unit} to ${parts[0]} or ${parts[1]}?`,
      priority: 1,
      source: 'rules',
      verified: true,
      ...(unit.startsWith('page') ? { templateKey: 'pages' } : {}),
    });
  }

  const exactCountRe = /\b(\d+)\s*[- ]?(pages?|screens?|concepts?|options?|videos?|articles?)\b/gi;
  let ecm;
  while ((ecm = exactCountRe.exec(safeText)) !== null) {
    const start = ecm.index;
    const end = ecm.index + ecm[0].length;
    const overlapsRange = countSpans.some(([s, e]) => start < e && end > s);
    if (overlapsRange) continue;
    const unit = ecm[2].toLowerCase();
    items.push({
      id: nextId(),
      category: unit.startsWith('page') ? 'page' : 'deliverable',
      status: 'confirmed',
      summary: `Count specified: ${ecm[0]}`,
      quote: { text: ecm[0], start, end },
      priority: 1,
      source: 'rules',
      verified: true,
      ...(unit.startsWith('page') ? { templateKey: 'pages' } : {}),
    });
  }

  // 5. Named Pages — extracted INDIVIDUALLY with exact offsets & false-positive guards
  const pageNames = [
    'Home',
    'Menu',
    'About',
    'Gallery',
    'Contact',
    'Services',
    'Blog',
    'Login',
    'Cart',
    'Checkout',
    'Pricing',
    'FAQ',
  ];
  const singlePageRe = new RegExp(`\\b(${pageNames.join('|')})\\b`, 'gi');
  let spm;
  while ((spm = singlePageRe.exec(safeText)) !== null) {
    const word = spm[0];
    const lowerWord = word.toLowerCase();
    const start = spm.index;
    const end = start + word.length;
    const before = safeText.slice(Math.max(0, start - 25), start);
    const after = safeText.slice(end, Math.min(safeText.length, end + 25));

    // False-positive guards
    if (lowerWord === 'home') {
      if (/(?:from|at|to|back|stay|work(?:ing)?\s+from)\s+$/i.test(before)) continue;
      if (/^\s+(?:delivery|service|care|decor|loan|made|cooked)\b/i.test(after)) continue;
    }
    if (lowerWord === 'about') {
      const inPageList = /[:,]\s*$/.test(before) && /^[,\s.]/.test(after);
      if (
        !inPageList &&
        /^\s+(?:\d+|a\b|an\b|the\b|my\b|our\b|your\b|this\b|that\b|it\b|how\b|what\b|when\b|where\b|two|three|four|five|ten|few|some|half|us\s+to\b)/i.test(
          after
        )
      ) {
        continue;
      }
      // Also guard lowercase "about" when not followed by "us" or "page" and not in a page list
      if (!inPageList && word === 'about' && !/^\s+(?:us|page)\b/i.test(after)) continue;
    }
    if (lowerWord === 'contact') {
      const inPageList = /[:,]\s*$/.test(before);
      if (/^\s+(?:form|me\b|you\b|details|info|number|email|person|directly)\b/i.test(after)) {
        continue;
      }
      if (!inPageList && /^\s+us\b/i.test(after) && !/^\s+us\s+page\b/i.test(after)) {
        continue;
      }
      if (!inPageList && /\b(?:please|to|can|will|should|may|must|don't|do\s+not)\s+$/i.test(before)) {
        continue;
      }
    }
    if (lowerWord === 'services') {
      const inPageList = /[:,]\s*$/.test(before);
      if (!inPageList && /(?:our|your|their|customer|cleaning|delivery|cloud)\s+$/i.test(before)) continue;
    }

    items.push({
      id: nextId(),
      category: 'page',
      status: 'confirmed',
      summary: `Page: ${word}`,
      quote: { text: word, start, end },
      priority: 1,
      source: 'rules',
      verified: true,
      templateKey: 'pages',
    });
  }

  // 6. Specific Features (non-greedy, clause-bounded; preserves dots inside emails/URLs)
  const featureRe =
    /\b(contact\s+form(?:\s+(?:must|should|to|that)\s+(?:[^\n;,.!?]|\.(?=\S)){1,60})?|payment\s+gateway|online\s+payments?|upi\s+payments?|admin\s+panel|user\s+login|otp\s+login|booking\s+system|order\s+groceries|place\s+orders|whatsapp\s+(?:chat|button|integration))/gi;
  let fm;
  while ((fm = featureRe.exec(safeText)) !== null) {
    const trimmed = trimClause(safeText, fm.index, fm.index + fm[0].length, vagueTerms);
    if (!trimmed.text) continue;
    items.push({
      id: nextId(),
      category: 'feature',
      status: 'confirmed',
      summary: `Feature: ${trimmed.text}`,
      quote: { text: trimmed.text, start: trimmed.start, end: trimmed.end },
      priority: 2,
      source: 'rules',
      verified: true,
      templateKey: 'features',
    });
  }

  // 7. Responsibility phrases (scoped to content/assets; excludes payment/feedback clauses)
  const contentAssetRe =
    /\b(content|photos?|images?|pictures?|pics?|text|copy|assets?|media|logos?|videos?|write[\s-]?ups?|materials?|files?|brand\s*kit|hum\s+(?:content\s+)?denge|aap\s+karo)\b/i;
  const nonContentRespRe = /\b(payment|pay|advance|deposit|invoice|money|fee|budget|feedback|approval)\b/i;
  const respRe =
    /\b((?:we|client)\s+will\s+(?:send|provide|share|give|supply)\s+(?:[^\n;,.!?]|\.(?=\S)){1,60}|you\s+will\s+(?:[^\n;,.!?]|\.(?=\S)){1,60}|content\s+hum\s+denge|hum\s+(?:content\s+)?denge|aap\s+karo)\b/gi;
  let rspm;
  while ((rspm = respRe.exec(safeText)) !== null) {
    const trimmed = trimClause(safeText, rspm.index, rspm.index + rspm[0].length, vagueTerms);
    if (!trimmed.text) continue;
    const isContentAsset = contentAssetRe.test(trimmed.text);
    if (!isContentAsset && nonContentRespRe.test(trimmed.text)) continue;
    if (!isContentAsset) continue;
    items.push({
      id: nextId(),
      category: 'responsibility',
      status: 'confirmed',
      summary: `Responsibility: ${trimmed.text}`,
      quote: { text: trimmed.text, start: trimmed.start, end: trimmed.end },
      priority: 2,
      source: 'rules',
      verified: true,
      templateKey: 'content-owner',
    });
  }

  // 8. Platforms (global /g flag so "Android and iOS" confirms both)
  const platRe = /\b(Android|iOS|Instagram|WordPress|Shopify|YouTube|WhatsApp|web)\b/gi;
  let ptm;
  while ((ptm = platRe.exec(safeText)) !== null) {
    const word = ptm[0];
    const start = ptm.index;
    const end = start + word.length;
    // Skip "web" when part of "web app", "web site", "web page" (already captured as deliverable)
    if (word.toLowerCase() === 'web') {
      const after = safeText.slice(end, end + 12);
      if (/^\s+(?:app|site|page)\b/i.test(after)) continue;
    }
    items.push({
      id: nextId(),
      category: 'platform',
      status: 'confirmed',
      summary: `Platform: ${word}`,
      quote: { text: word, start, end },
      priority: 2,
      source: 'rules',
      verified: true,
      templateKey: 'platforms',
    });
  }

  // 8b. Explicit exclusions ("Out of scope: payments", "we don't need a blog", "login nahi chahiye")
  // become confirmed out-of-scope items, so the template does not ask about what the client ruled out.
  // A bare "no X" is left out on purpose: "no idea", "no more than 5 pages" are not exclusions.
  const exclusionRe =
    /\b(?:out\s+of\s+scope|not\s+in\s+scope|not\s+included|(?:we\s+)?(?:don'?t|do\s+not)\s+(?:need|want)|no\s+need\s+for)\b\s*[:\-–]?\s*[^.!?\n]+|[^.!?\n,]+\bnahi\s+chahiye\b/gi;
  let exm;
  while ((exm = exclusionRe.exec(safeText)) !== null) {
    const raw = exm[0];
    const lead = raw.length - raw.trimStart().length;
    const text = raw.trim();
    const start = exm.index + lead;
    const end = start + text.length;
    // What the client ruled out is not also a request ("Login nahi chahiye" is not "Page: Login").
    for (let i = items.length - 1; i >= 0; i--) {
      const q = items[i].quote;
      if (items[i].status === 'confirmed' && q && q.start >= start && q.end <= end) items.splice(i, 1);
    }
    items.push({
      id: nextId(),
      category: 'constraint',
      status: 'confirmed',
      summary: (/^out\s+of\s+scope/i.test(text) ? text : `Out of scope: ${text}`).slice(0, 300),
      quote: { text, start, end: start + text.length },
      priority: 2,
      source: 'rules',
      verified: true,
    });
  }

  // 9. Vague terms become Unclear review items if not already covered at that offset.
  // One item per word: "ASAP ... asap" is one open question (all spans stay highlighted via vagueTerms).
  const seenTerms = new Set();
  for (const vt of vagueTerms) {
    const alreadyCovered = items.some(
      (it) => it.status === 'unclear' && it.quote && vt.start < it.quote.end && vt.end > it.quote.start
    );
    const lowerTerm = vt.term.toLowerCase();
    if (alreadyCovered || seenTerms.has(lowerTerm)) continue;
    seenTerms.add(lowerTerm);
    const isTimelineVague = /^(quickly|asap|urgent|soon|jaldi|fast)$/i.test(lowerTerm);
    const question =
      lowerTerm.startsWith('like ')
        ? `When you say "${vt.term}", do you mean only the visual style or full ordering/backend features?`
        : VAGUE_QUESTIONS[lowerTerm] ||
          `Could you share a concrete example of what "${vt.term}" means to you?`;

    items.push({
      id: nextId(),
      category: isTimelineVague ? 'deadline' : 'design',
      status: 'unclear',
      summary: `Vague term: "${vt.term}"`,
      quote: { text: vt.term, start: vt.start, end: vt.end },
      reason: vt.why,
      question,
      priority: isTimelineVague ? 1 : 2,
      source: 'rules',
      verified: true,
    });
  }

  return { projectType, items, vagueTerms, redFlags };
}
