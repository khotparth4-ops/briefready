/**
 * Red-Flag Detector for risky scope, revision, and payment language (English + Hinglish).
 * Returns exact offsets in the original text plus polite counter-replies.
 */

/** @type {ReadonlyArray<{ id: string, label: string, pattern: RegExp, risk: string, counterReply: string }>} */
export const RED_FLAG_RULES = Object.freeze([
  {
    id: 'unlimited-revisions',
    label: 'Unlimited revisions',
    pattern: /\bunlimited\s+revisions?\b/gi,
    risk: 'Open-ended revision loops can stretch a fixed-price project indefinitely.',
    counterReply:
      'I include 2 structured rounds of revisions so we stay on schedule; additional rounds can be billed at a fixed per-round rate.',
  },
  {
    id: 'pay-after-launch',
    label: 'Pay after launch',
    pattern: /\bpay\s+after\s+launch\b/gi,
    risk: '100% post-launch payment leaves you unprotected if the client delays launch.',
    counterReply:
      'I work with a 50% advance to start, 25% on staging approval, and the final 25% right before live handover.',
  },
  {
    id: 'payment-after-completion',
    label: 'Payment after completion',
    pattern: /\bpayment\s+after\s+completion\b/gi,
    risk: 'Zero upfront commitment shifts all cash-flow and scope-abandonment risk onto you.',
    counterReply:
      'To reserve my calendar, I split payment into 50% upfront deposit and 50% upon staging sign-off before final delivery.',
  },
  {
    id: 'baad-mein-payment',
    label: 'Deferred payment (Hinglish)',
    pattern: /\bbaad\s+mein\s+payment\b/gi,
    risk: 'Deferred payment ("baad mein payment") without milestones risks non-payment.',
    counterReply:
      'Kaam start karne ke liye 50% advance aur final handover se pehle 50% balance rakh lete hain, taaki dono sides clear rahein.',
  },
  {
    id: 'bas-thoda-sa-change',
    label: 'Informal scope creep (Hinglish)',
    pattern: /\bbas\s+thoda\s+sa\s+change\b/gi,
    risk: 'Informal scope creep phrases often lead to unbilled extra work.',
    counterReply:
      'Chhote tweaks included revision rounds mein cover honge; naye features ya layout changes ko alag se estimate karke confirm karenge.',
  },
  {
    id: 'free-sample',
    label: 'Unpaid spec / trial work',
    pattern: /\bfree\s+(?:sample|trial(?:\s+work)?|demo\s+design)\b/gi,
    risk: 'Unpaid spec work consumes capacity with no guarantee of a contract.',
    counterReply:
      'I do not do unpaid trial work, but I can share relevant portfolio case studies or start with a small paid discovery milestone.',
  },
  {
    id: 'for-exposure',
    label: 'Payment in exposure',
    pattern: /\b(?:for|in\s+exchange\s+for)\s+exposure\b|\bgreat\s+exposure\b/gi,
    risk: 'Exposure does not pay bills and signals an unfunded project.',
    counterReply:
      'I appreciate the visibility, though I only take on paid engagements. Happy to suggest a smaller starter scope that fits your budget.',
  },
  {
    id: 'small-change',
    label: 'Minimised change request',
    pattern: /\bsmall\s+changes?\b/gi,
    risk: '"Small changes" frequently mask database, layout, or logic rewrites.',
    counterReply:
      'Let us define what counts as a minor text/image tweak versus a new feature so there are no surprises later.',
  },
  {
    id: 'just-a-quick',
    label: 'Minimised effort',
    pattern: /\bjust\s+a\s+quick\b/gi,
    risk: 'Minimises effort and sets unrealistic turnaround or pricing expectations.',
    counterReply:
      'Let us list the exact deliverables first so I can give you an honest time and cost estimate.',
  },
  {
    id: 'should-be-easy',
    label: 'Assumed low complexity',
    pattern: /\bshould\s+be\s+(?:easy|simple|quick)\b/gi,
    risk: 'Assumes technical complexity without discovery.',
    counterReply:
      'Once we confirm the exact integrations and edge cases, I will confirm the effort and timeline accurately.',
  },
  {
    id: 'full-app',
    label: 'Unbounded "full app" scope',
    pattern: /\bfull\s+app\b/gi,
    risk: '"Full app" implies consumer app, admin dashboard, backend APIs, and store deployment.',
    counterReply:
      'Let us list each module separately (user app, admin panel, backend, store publishing) so we agree on what is in v1.',
  },
]);

/** Detects risky scope, revision, and payment red flags with exact offsets and polite counter-replies. */
export function detectRedFlags(text) {
  if (typeof text !== 'string' || !text) return [];
  const flags = [];
  let seq = 1;

  for (const rule of RED_FLAG_RULES) {
    const re = new RegExp(rule.pattern.source, rule.pattern.flags);
    let m;
    while ((m = re.exec(text)) !== null) {
      flags.push({
        id: `rf-${rule.id}-${seq++}`,
        phrase: m[0],
        start: m.index,
        end: m.index + m[0].length,
        label: rule.label,
        risk: rule.risk,
        counterReply: rule.counterReply,
      });
    }
  }

  flags.sort((a, b) => a.start - b.start);
  return flags;
}
