/**
 * ISO-date-safe PII masking & restoration for outbound AI calls.
 * Masks emails and phone numbers into deterministic placeholders ([EMAIL_1], [PHONE_1])
 * without corrupting ISO dates (2026-01-20), DMY dates (15/01/2026), or budgets (₹25,000).
 */

const EMAIL_RE = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;
const PHONE_CANDIDATE_RE =
  /(?<!\d)(?:\+\d{1,3}[\s.-]?)?(?:\(\d{2,5}\)[\s.-]?)?\d{2,5}(?:[\s.-]\d{2,8}){1,4}(?!\d)|(?<!\d)(?:\+\d{1,3}[\s.-]?)?\d{10,15}(?!\d)/g;

const ISO_DATE_RE = /^\d{4}[-/]\d{2}[-/]\d{2}$/;
const DMY_DATE_RE = /^\d{1,2}[-/]\d{1,2}[-/]\d{2,4}$/;
const ISO_DATETIME_PREFIX_RE = /^\d{4}[-/]\d{2}[-/]\d{2}[\sT]\d{1,2}$/;
const DMY_DATETIME_PREFIX_RE = /^\d{1,2}[-/]\d{1,2}[-/]\d{2,4}[\sT]\d{1,2}$/;
const BARE_NUMERIC_RANGE_RE = /^(\d{4,5})\s*-\s*(\d{4,5})$/;
const CURRENCY_PREFIX_RE = /(?:₹|Rs\.?|INR|\$|USD|€|£|budget\s*(?:is|of|:|-)?)\s*$/i;

/** Masks emails and phone numbers in text, returning maskedText and a reversible replacements list. */
export function maskPII(text) {
  if (typeof text !== 'string' || text.length === 0) {
    return { maskedText: text || '', replacements: [] };
  }

  /** @type {Array<{ token: string, original: string, type: 'email' | 'phone' }>} */
  const replacements = [];
  let emailCount = 0;
  let phoneCount = 0;

  let masked = text.replace(EMAIL_RE, (match) => {
    emailCount += 1;
    const token = `[EMAIL_${emailCount}]`;
    replacements.push({ token, original: match, type: 'email' });
    return token;
  });

  masked = masked.replace(PHONE_CANDIDATE_RE, (match, offset, fullText) => {
    const trimmed = match.trim();
    if (ISO_DATE_RE.test(trimmed) || DMY_DATE_RE.test(trimmed)) {
      return match;
    }
    const nextChar = fullText[offset + match.length];
    if (
      (ISO_DATETIME_PREFIX_RE.test(trimmed) || DMY_DATETIME_PREFIX_RE.test(trimmed)) &&
      nextChar === ':'
    ) {
      return match;
    }

    const digits = trimmed.replace(/\D/g, '');
    const hasPlus = trimmed.startsWith('+');
    if (digits.length > 15) return match;
    if (hasPlus ? digits.length < 8 : digits.length < 10) {
      return match;
    }

    // Exclude bare numeric/budget ranges like "Rs 10000-20000" or "10000-20000"
    if (!hasPlus && !trimmed.includes('(')) {
      const rangeMatch = trimmed.match(BARE_NUMERIC_RANGE_RE);
      if (rangeMatch) {
        const before = fullText.slice(Math.max(0, offset - 25), offset);
        if (CURRENCY_PREFIX_RE.test(before)) {
          return match;
        }
        const left = Number(rangeMatch[1]);
        const right = Number(rangeMatch[2]);
        if (left < right && left % 100 === 0 && right % 100 === 0) {
          return match;
        }
      }
    }

    phoneCount += 1;
    const token = `[PHONE_${phoneCount}]`;
    replacements.push({ token, original: match, type: 'phone' });
    return token;
  });

  return { maskedText: masked, replacements };
}

/** Restores any masked PII tokens ([EMAIL_1], [PHONE_1]) inside a string back to their original values. */
export function unmaskToken(text, replacements) {
  if (typeof text !== 'string' || !Array.isArray(replacements) || replacements.length === 0) {
    return text;
  }
  let result = text;
  for (const rep of replacements) {
    if (rep && rep.token && typeof rep.original === 'string' && result.includes(rep.token)) {
      result = result.split(rep.token).join(rep.original);
    }
  }
  return result;
}
