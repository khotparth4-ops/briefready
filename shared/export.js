/**
 * Markdown and WhatsApp plain-text exporters, plus Multi-Tone question formatter
 * (Friendly, Formal, Hinglish). Zero external dependencies.
 */

import { TBC } from './types.js';

const HINGLISH_REPLACEMENTS = [
  [/^What exact target date do you need this completed by\?$/i, 'Exact kis date tak aapko yeh complete chahiye?'],
  [/^What exact calendar date do you need the final delivery\?$/i, 'Final delivery ke liye exact calendar date kya rahegi?'],
  [/^What exact calendar date do you need the first version ready\?$/i, 'First version kis exact date tak ready chahiye?'],
  [/^Do you have an approved budget range in mind for this project\?$/i, 'Is project ke liye aapka approximate budget range kya hai?'],
  [/^Will you provide all text, photos, and branding assets, or should we create them\?$/i, 'Text, photos aur branding assets aap denge ya humein arrange karne honge?'],
  [/^Which exact pages do you need \(e\.g\., Home, About, Services, Contact\)\?$/i, 'Kaun-kaun se exact pages chahiye (jaise Home, About, Services, Contact)?'],
  [/^Do you need contact forms, online payments, booking, or user login\?$/i, 'Kya website mein contact form, online payment, booking ya user login chahiye?'],
  [/^Do you already own a domain and hosting, or should we help set those up\?$/i, 'Kya aapke paas domain aur hosting already hai, ya humein setup karna hoga?'],
  [/^Can you share 2-3 websites whose look and feel you like\?$/i, 'Kya aap 2-3 reference websites share kar sakte hain jinka look aapko pasand hai?'],
  [/^Are 2 structured rounds of revisions included before final sign-off\?$/i, 'Kya final sign-off se pehle 2 rounds of revisions theek rahenge?'],
  [/^Who will be the single point of contact for final approvals\?$/i, 'Final approvals ke liye single point of contact kaun hoga?'],
  [/^Do you need Android only, iOS only, or both platforms\?$/i, 'Kya aapko sirf Android, sirf iOS, ya dono platforms ke liye app chahiye?'],
  [/^How many distinct initial logo concepts would you like to review \(e\.g\., 2 or 3\)\?$/i, 'Shuruat mein kitne logo concepts dekhna chahenge (jaise 2 ya 3)?'],
  [/^Will the website be in English only, or additional languages too\?$/i, 'Website sirf English mein hogi ya aur languages bhi chahiye?'],
  [/^Should we optimize primarily for mobile phones as well as desktop browsers\?$/i, 'Kya website ko mobile phones aur desktop dono ke liye optimize karna hai?'],
  [/^Will you manage updates yourself after launch, or do you want a maintenance plan\?$/i, 'Launch ke baad updates aap khud manage karenge ya monthly maintenance plan chahiye?'],
];

/** Translates known English questions to Hinglish, falling back cleanly for custom/AI questions. */
function translateQuestionToHinglish(text) {
  const clean = String(text || '').trim();
  for (const [pattern, replacement] of HINGLISH_REPLACEMENTS) {
    if (pattern.test(clean)) {
      return clean.replace(pattern, replacement);
    }
  }
  return clean;
}

/** Formats the 10-field Brief as Markdown or WhatsApp plain text (*bold* only). */
export function formatBrief(brief, format = 'markdown') {
  const isWhatsApp = format === 'whatsapp';
  const fields = Array.isArray(brief) ? brief : [];
  const header = isWhatsApp ? '*PROJECT SCOPE BRIEF*' : '## Project Scope Brief';
  const lines = fields.map((f) => {
    const label = String(f?.label || f?.key || 'Field');
    const value = String(f?.value || TBC);
    return isWhatsApp ? `*${label}:* ${value}` : `- **${label}:** ${value}`;
  });
  return `${header}\n\n${lines.join('\n')}`;
}

/** Formats the Deliverables Checklist as Markdown or WhatsApp plain text (*bold* only). */
export function formatChecklist(checklist, format = 'markdown') {
  const isWhatsApp = format === 'whatsapp';
  const entries = Array.isArray(checklist) ? checklist : [];
  const header = isWhatsApp ? '*DELIVERABLES CHECKLIST*' : '## Deliverables Checklist';
  if (entries.length === 0) {
    return `${header}\n\n(No confirmed deliverables yet)`;
  }
  const lines = entries.map((entry) => {
    const box = entry?.done ? '[x]' : '[ ]';
    const text = String(entry?.text || '').trim();
    return isWhatsApp ? `${box} ${text}` : `- ${box} ${text}`;
  });
  return `${header}\n\n${lines.join('\n')}`;
}

/** Formats numbered Client Questions in Friendly, Formal, or Hinglish tone (Markdown or WhatsApp). */
export function formatQuestions(questions, options = {}) {
  const tone = options.tone || 'friendly';
  const isWhatsApp = options.format === 'whatsapp';
  const list = Array.isArray(questions) ? questions : [];

  const headers = {
    formal:
      'Hello,\n\nThank you for sharing your project details. Before we finalize the scope and timeline, could you please confirm the following points?',
    friendly:
      'Hi! Thanks for sharing the details — excited to help with this. A few quick questions so we get everything spot-on from day one:',
    hinglish:
      'Hi! Details share karne ke liye thanks. Kaam start karne se pehle bas yeh kuch points confirm kar dijiye taaki koi confusion na rahe:',
  };
  const footers = {
    formal: 'Once these are confirmed, I will share the finalized scope and schedule. Best regards.',
    friendly: 'Once you reply to these, I will lock in the plan and get started right away!',
    hinglish: 'Aapke answers milte hi hum final scope aur timeline lock karke start kar denge!',
  };

  const title = isWhatsApp ? '*QUESTIONS TO CONFIRM*' : '## Questions to Confirm';
  if (list.length === 0) {
    return `${title}\n\n(No open questions)`;
  }

  const lines = list.map((q, idx) => {
    const raw = String(q?.text || '').trim();
    const body = tone === 'hinglish' ? translateQuestionToHinglish(raw) : raw;
    return `${idx + 1}. ${body}`;
  });

  const greeting = headers[tone] || headers.friendly;
  const closing = footers[tone] || footers.friendly;
  return `${title}\n\n${greeting}\n\n${lines.join('\n')}\n\n${closing}`;
}

/** Formats the complete BriefReady export (Brief + Checklist + Questions) in Markdown or WhatsApp format. */
export function formatFullReport(review, options = {}) {
  const format = options.format || 'markdown';
  const tone = options.tone || 'friendly';
  const briefSection = formatBrief(review?.brief || [], format);
  const checklistSection = formatChecklist(review?.checklist || [], format);
  const questionsSection = formatQuestions(review?.questions || [], { tone, format });
  const divider = format === 'whatsapp' ? '\n\n---\n\n' : '\n\n---\n\n';
  return [briefSection, checklistSection, questionsSection].join(divider);
}
