import test from 'node:test';
import assert from 'node:assert/strict';
import {
  TBC,
  SAMPLE_REQUESTS,
  COMMON_DECISIONS,
  PROJECT_TEMPLATES,
  maskPII,
  unmaskToken,
  similarity,
  verifyQuote,
  sanitizeAndVerifyLLMItems,
  detectProjectType,
  detectVagueTerms,
  runRulesEngine,
  detectRedFlags,
  getTemplateDecisions,
  isDecisionCovered,
  generateMissingItems,
  mergeReview,
  buildBriefFromReview,
  buildChecklistFromReview,
  buildQuestionsFromReview,
  computeClarityScore,
  buildDecisionHeatmap,
  parseTargetDate,
  countWorkingDays,
  checkDeadlineReality,
  buildGapCards,
  formatBrief,
  formatChecklist,
  formatQuestions,
  formatFullReport,
  runRulesOnlyReview,
} from '../../shared/index.js';

// =============================================================================
// ACCEPTANCE ITEM #1: "Build a modern website quickly."
// =============================================================================
test('Acceptance #1: "Build a modern website quickly."', () => {
  const input = 'Build a modern website quickly.';
  const review = runRulesOnlyReview(input);

  assert.equal(review.projectType, 'website');
  assert.equal(review.mode, 'rules-only');

  const confirmed = review.items.filter((i) => i.status === 'confirmed');
  assert.equal(confirmed.length, 1, 'Should have exactly 1 confirmed item (website)');
  assert.equal(confirmed[0].verified, true);
  assert.equal(confirmed[0].quote.text, 'website');
  assert.equal(input.slice(confirmed[0].quote.start, confirmed[0].quote.end), 'website');

  const unclearQuotes = review.items
    .filter((i) => i.status === 'unclear')
    .map((i) => i.quote?.text.toLowerCase());
  assert.ok(unclearQuotes.includes('modern'), 'modern must be unclear');
  assert.ok(unclearQuotes.includes('quickly'), 'quickly must be unclear');

  const missingKeys = review.items
    .filter((i) => i.status === 'missing')
    .map((i) => i.templateKey);
  assert.ok(missingKeys.length >= 5, 'Should have at least 5 missing decisions');
  for (const requiredKey of ['pages', 'budget', 'content-owner', 'hosting-domain', 'done-definition']) {
    assert.ok(missingKeys.includes(requiredKey), `Missing must include ${requiredKey}`);
  }

  // Every missing item must have no quote
  for (const m of review.items.filter((i) => i.status === 'missing')) {
    assert.equal(m.quote, undefined);
  }

  // Brief shows "To be confirmed" for pagesFeatures, deadline, budget, contentOwner
  const briefMap = Object.fromEntries(review.brief.map((f) => [f.key, f.value]));
  assert.equal(review.brief.length, 10, 'Brief must have all 10 MODEL C fields');
  assert.equal(briefMap.projectType, 'Website');
  assert.equal(briefMap.deliverables, 'website');
  assert.equal(briefMap.pagesFeatures, TBC);
  assert.equal(briefMap.deadline, TBC);
  assert.equal(briefMap.budget, TBC);
  assert.equal(briefMap.contentOwner, TBC);
});

// =============================================================================
// ACCEPTANCE ITEM #2: Bakery sample (5 pages, form, content, deadline, budget)
// =============================================================================
test('Acceptance #2: Bakery sample confirms all 5 pages individually, contact form, content, deadline, budget', () => {
  const bakery = SAMPLE_REQUESTS.find((s) => s.id === 'bakery-clear').text;
  const review = runRulesOnlyReview(bakery);

  assert.equal(review.projectType, 'website');

  const confirmed = review.items.filter((i) => i.status === 'confirmed');
  // Every confirmed item must be verified and slice back to original text
  for (const item of confirmed) {
    assert.equal(item.verified, true);
    assert.ok(item.quote, `Confirmed item ${item.id} must have a quote`);
    assert.equal(bakery.slice(item.quote.start, item.quote.end), item.quote.text);
  }

  // All 5 named pages confirmed as individual items
  const confirmedPages = confirmed
    .filter((i) => i.category === 'page')
    .map((i) => i.quote.text);
  for (const page of ['Home', 'Menu', 'About', 'Gallery', 'Contact']) {
    assert.ok(confirmedPages.includes(page), `Expected individual confirmed page "${page}"`);
  }

  // Contact form, content owner, 20 January, ₹25,000 confirmed
  assert.ok(
    confirmed.some((i) => i.category === 'feature' && /contact form.*orders@bakery\.in/i.test(i.quote.text)),
    'Contact form feature must be confirmed including email'
  );
  assert.ok(
    confirmed.some((i) => i.category === 'responsibility' && /we will send photos and text/i.test(i.quote.text)),
    'Content owner must be confirmed'
  );
  assert.ok(
    confirmed.some((i) => i.category === 'deadline' && i.quote.text === '20 January'),
    'Deadline 20 January must be confirmed'
  );
  assert.ok(
    confirmed.some((i) => i.category === 'budget' && i.quote.text.includes('₹25,000')),
    'Budget ₹25,000 must be confirmed'
  );

  // None of pages, content-owner, deadline, budget appear in missing
  const missingKeys = review.items
    .filter((i) => i.status === 'missing')
    .map((i) => i.templateKey);
  for (const coveredKey of ['pages', 'features', 'content-owner', 'deadline', 'budget']) {
    assert.ok(!missingKeys.includes(coveredKey), `${coveredKey} must NOT be missing`);
  }
});

// =============================================================================
// ACCEPTANCE ITEM #3: 3-tier verifyQuote + Invented AI quote can NEVER be Confirmed
// =============================================================================
test('Acceptance #3a: verifyQuote 3-tier verification & min-length guard', () => {
  const original = 'We need a 5-page website — launch before “20 January”. Budget ₹25,000.';

  // (a) Exact match
  const exact = verifyQuote(original, '5-page website');
  assert.equal(exact.found, true);
  assert.equal(exact.verified, true);
  assert.equal(exact.tier, 'exact');
  assert.equal(original.slice(exact.quote.start, exact.quote.end), '5-page website');

  // (b) Normalized match (case, whitespace, smart quotes & em-dash)
  const norm = verifyQuote(original, 'website -   launch before "20 january"');
  assert.equal(norm.found, true);
  assert.equal(norm.verified, true);
  assert.equal(norm.tier, 'normalized');
  assert.equal(original.slice(norm.quote.start, norm.quote.end), 'website — launch before “20 January”');

  // (c) Fuzzy match >= 0.90 (minor single-char typo in longer phrase, testing flexible window)
  const fuzzy = verifyQuote(original, 'launch before "20 Janury"');
  assert.equal(fuzzy.found, true);
  assert.equal(fuzzy.verified, true);
  assert.equal(fuzzy.tier, 'fuzzy');
  assert.ok(fuzzy.score >= 0.90);
  assert.equal(original.slice(fuzzy.quote.start, fuzzy.quote.end), fuzzy.quote.text);

  // (d) Paraphrase must fail
  const paraphrase = verifyQuote(original, 'five pages for the site');
  assert.equal(paraphrase.found, false);

  // (e) Invented quote must fail
  const invented = verifyQuote(original, 'budget of $5,000');
  assert.equal(invented.found, false);

  // (f) 1-char trivial quote "a" and "." must be rejected
  assert.equal(verifyQuote(original, 'a').found, false);
  assert.equal(verifyQuote(original, '.').found, false);
  assert.equal(verifyQuote(original, '---').found, false);

  // Numeric/currency 1-char token is permitted if present
  assert.equal(verifyQuote(original, '5').found, true);
});

test('Acceptance #3b: sanitizeAndVerifyLLMItems + mergeReview + buildBriefFromReview block invented quotes', () => {
  const original = 'Build a modern website quickly.';
  const llmResult = {
    projectType: 'website',
    items: [
      {
        category: 'deliverable',
        status: 'confirmed',
        summary: 'Client wants a website',
        quote: 'website',
        priority: 1,
      },
      {
        category: 'budget',
        status: 'confirmed',
        summary: 'Budget is $5,000',
        quote: 'budget of $5,000', // INVENTED!
        priority: 1,
      },
      {
        category: 'deadline',
        status: 'confirmed',
        summary: 'Launch on 30 March',
        quote: 'needs it ready by March', // PARAPHRASE / INVENTED!
        priority: 1,
      },
      {
        category: 'constraint',
        status: 'missing',
        summary: 'Missing revision limit',
        quote: 'website', // MUST BE STRIPPED from missing!
        priority: 3,
      },
    ],
  };

  const sanitized = sanitizeAndVerifyLLMItems(original, llmResult.items);
  assert.equal(sanitized[0].status, 'confirmed');
  assert.equal(sanitized[0].verified, true);

  // Invented budget downgraded to unclear with verified: false and no quote
  assert.equal(sanitized[1].status, 'unclear');
  assert.equal(sanitized[1].verified, false);
  assert.equal(sanitized[1].quote, undefined);
  assert.match(sanitized[1].reason, /quote could not be found/i);

  // Paraphrase downgraded to unclear
  assert.equal(sanitized[2].status, 'unclear');
  assert.equal(sanitized[2].verified, false);
  assert.equal(sanitized[2].quote, undefined);

  // Missing item quote stripped
  assert.equal(sanitized[3].status, 'missing');
  assert.equal(sanitized[3].quote, undefined);

  // Merge + Brief builder: invented budget/deadline must NEVER enter brief
  const rulesResult = runRulesEngine(original);
  const merged = mergeReview({ original, rulesResult, llmResult, mode: 'ai' });
  const briefMap = Object.fromEntries(merged.brief.map((f) => [f.key, f.value]));
  assert.equal(briefMap.budget, TBC);
  assert.equal(briefMap.deadline, TBC);

  // Even if someone passes an unverified confirmed item directly to buildBriefFromReview, it is ignored
  const forgedBrief = buildBriefFromReview(
    [
      {
        id: 'forged-1',
        category: 'budget',
        status: 'confirmed',
        summary: 'Budget $99,000',
        quote: { text: '$99,000', start: 0, end: 7 },
        priority: 1,
        source: 'llm',
        verified: false,
      },
    ],
    'website'
  );
  assert.equal(forgedBrief.find((f) => f.key === 'budget').value, TBC);
});

// =============================================================================
// ACCEPTANCE ITEM #5: Editable & Copyable Brief, Checklist, Questions (MD + WhatsApp + 3 Tones)
// =============================================================================
test('Acceptance #5: Exports in Markdown and WhatsApp plain text have zero "undefined" and proper formatting', () => {
  const review = runRulesOnlyReview(SAMPLE_REQUESTS[1].text); // Bakery sample

  for (const format of ['markdown', 'whatsapp']) {
    for (const tone of ['friendly', 'formal', 'hinglish']) {
      const briefText = formatBrief(review.brief, format);
      const checklistText = formatChecklist(review.checklist, format);
      const questionsText = formatQuestions(review.questions, { tone, format });
      const fullText = formatFullReport(review, { tone, format });

      for (const out of [briefText, checklistText, questionsText, fullText]) {
        assert.ok(out.length > 20);
        assert.ok(!out.includes('undefined'), `Export (${format}/${tone}) must never contain "undefined"`);
      }

      if (format === 'whatsapp') {
        assert.ok(!briefText.includes('##'), 'WhatsApp brief must not contain Markdown ## headings');
        assert.ok(!briefText.includes('**'), 'WhatsApp brief must use *bold* not **bold**');
        assert.ok(briefText.includes('*PROJECT SCOPE BRIEF*'));
      } else {
        assert.ok(briefText.includes('## Project Scope Brief'));
        assert.ok(briefText.includes('**Budget:**'));
      }
    }
  }

  // Hinglish tone translates standard questions
  const vagueReview = runRulesOnlyReview('Build a modern website quickly.');
  const hinglishQ = formatQuestions(vagueReview.questions, { tone: 'hinglish', format: 'whatsapp' });
  assert.match(hinglishQ, /budget range kya hai/i);
  assert.match(hinglishQ, /Kaun-kaun se exact pages chahiye/i);
});

// =============================================================================
// EXTRA HARDENING & EDGE-CASE REGRESSION TESTS
// =============================================================================
test('Greedy regex non-regression: "We will send photos and text and make it modern" does NOT confirm "modern"', () => {
  const input = 'We need a website. We will send photos and text and make it modern.';
  const result = runRulesEngine(input);

  const resp = result.items.find((i) => i.category === 'responsibility' && i.status === 'confirmed');
  assert.ok(resp, 'Responsibility should be confirmed');
  assert.ok(!resp.quote.text.toLowerCase().includes('modern'), 'Confirmed responsibility must NOT swallow "modern"');
  assert.equal(input.slice(resp.quote.start, resp.quote.end), resp.quote.text);

  const modernUnclear = result.items.find(
    (i) => i.status === 'unclear' && i.quote?.text.toLowerCase() === 'modern'
  );
  assert.ok(modernUnclear, '"modern" must remain unclear');
});

test('False-positive guards: "working from home", "about 2 weeks", "50k users", "contact me"', () => {
  const input =
    'I am working from home and have about 2 weeks to launch an app for 50k users. Please contact me for details.';
  const result = runRulesEngine(input);

  assert.equal(
    result.items.filter((i) => i.category === 'page').length,
    0,
    'Should not falsely detect Home, About, or Contact as website pages'
  );
  assert.equal(
    result.items.filter((i) => i.category === 'budget').length,
    0,
    'Should not falsely detect "50k users" as a budget'
  );
});

test('detectProjectType priority & global /g platforms ("website with a logo", "web app", "Android and iOS")', () => {
  assert.equal(detectProjectType('We need a website with a logo'), 'website');
  assert.equal(detectProjectType('Build a web app for inventory'), 'website');
  assert.equal(detectProjectType('Need a logo and brand identity'), 'logo-branding');
  assert.equal(detectProjectType('Simple app like Swiggy for our society'), 'mobile-app');

  const platResult = runRulesEngine('Build a mobile app for Android and iOS.');
  const platforms = platResult.items
    .filter((i) => i.category === 'platform' && i.status === 'confirmed')
    .map((i) => i.quote.text);
  assert.deepEqual(platforms, ['Android', 'iOS']);

  // Case-insensitive "like <brand>"
  const vague = detectVagueTerms('simple app like swiggy for our society');
  assert.ok(vague.some((v) => v.term.toLowerCase() === 'like swiggy'));
});

test('Hinglish sample: detects jaldi, modern, 3-4 pages as unclear and confirms content hum denge', () => {
  const hinglish = SAMPLE_REQUESTS.find((s) => s.id === 'hinglish-website').text;
  const review = runRulesOnlyReview(hinglish);

  assert.equal(review.projectType, 'website');
  const unclearTexts = review.items
    .filter((i) => i.status === 'unclear')
    .map((i) => i.quote?.text.toLowerCase());
  assert.ok(unclearTexts.includes('jaldi'));
  assert.ok(unclearTexts.includes('modern'));
  assert.ok(unclearTexts.includes('3-4 pages'));

  const resp = review.items.find((i) => i.category === 'responsibility' && i.status === 'confirmed');
  assert.ok(resp);
  assert.equal(hinglish.slice(resp.quote.start, resp.quote.end), resp.quote.text);
});

test('All template decision keys exist and isDecisionCovered works across all project types', () => {
  const allKeys = [
    ...COMMON_DECISIONS.map((d) => d.key),
    ...Object.values(PROJECT_TEMPLATES).flat().map((d) => d.key),
  ];
  assert.ok(allKeys.length >= 32, `Expected at least 32 template keys, got ${allKeys.length}`);

  // Verify every single key can be covered via templateKey or domain item
  for (const key of allKeys) {
    assert.equal(isDecisionCovered(key, []), false);
    assert.equal(
      isDecisionCovered(key, [
        { id: 'x', category: 'other', status: 'confirmed', summary: 'Covered', templateKey: key, priority: 1, source: 'rules', verified: true },
      ]),
      true
    );
  }

  // Raw text mentioning "logo" does not falsely suppress content-owner unless a responsibility/content item exists
  const logoReview = runRulesOnlyReview('need a logo, something premium, few options');
  assert.equal(logoReview.projectType, 'logo-branding');
  assert.ok(
    logoReview.items.some((i) => i.status === 'missing' && i.templateKey === 'content-owner'),
    '"logo" must NOT suppress content-owner'
  );
  assert.equal(getTemplateDecisions('website').length, 13);
  assert.equal(generateMissingItems('mobile-app', []).length, 11);
});

test('ISO-date-safe maskPII masks emails & phones without corrupting ISO dates, and unmaskToken restores quotes', () => {
  const text =
    'Launch on 2026-01-20. Contact orders@bakery.in or +91 98765-43210 (alt: 9876543210). Budget ₹25,000.';
  const { maskedText, replacements } = maskPII(text);

  assert.ok(maskedText.includes('2026-01-20'), 'ISO date 2026-01-20 must NEVER be masked');
  assert.ok(maskedText.includes('₹25,000'), 'Budget must NEVER be masked');
  assert.ok(!maskedText.includes('orders@bakery.in'), 'Email must be masked');
  assert.ok(!maskedText.includes('98765-43210'), 'Phone with country code must be masked');
  assert.ok(!maskedText.includes('9876543210'), '10-digit phone must be masked');
  assert.equal(replacements.length, 3);

  // Restoration before verifyQuote allows masked quotes from AI to verify against original
  const restored = unmaskToken('Contact [EMAIL_1] or [PHONE_1]', replacements);
  assert.equal(restored, 'Contact orders@bakery.in or +91 98765-43210');

  const verified = sanitizeAndVerifyLLMItems(
    text,
    [
      {
        category: 'feature',
        status: 'confirmed',
        summary: 'Email orders to bakery',
        quote: 'Contact [EMAIL_1]',
        priority: 2,
      },
    ],
    replacements
  );
  assert.equal(verified[0].status, 'confirmed');
  assert.equal(verified[0].verified, true);
  assert.equal(verified[0].quote.text, 'Contact orders@bakery.in');
  assert.equal(text.slice(verified[0].quote.start, verified[0].quote.end), 'Contact orders@bakery.in');
});

test('Red-Flag Detector, Clarity Score, Decision Heatmap, Mon-Sat Holiday Deadline Check & Gap Cards', () => {
  const risky = SAMPLE_REQUESTS.find((s) => s.id === 'risky-red-flags').text;
  const flags = detectRedFlags(risky);
  const flagIds = flags.map((f) => f.label.toLowerCase());
  assert.ok(flags.length >= 3, 'Should detect full app, unlimited revisions, pay after launch');
  assert.ok(flagIds.some((l) => l.includes('unlimited revisions')));
  assert.ok(flagIds.some((l) => l.includes('pay after launch')));
  for (const f of flags) {
    assert.equal(risky.slice(f.start, f.end), f.phrase);
    assert.ok(f.counterReply.length > 10);
  }

  // Hinglish red flags
  const hinglishFlags = detectRedFlags('baad mein payment kar denge, bas thoda sa change hai');
  assert.equal(hinglishFlags.length, 2);

  // Clarity score: Bakery (clear) > Vague website
  const bakeryReview = runRulesOnlyReview(SAMPLE_REQUESTS[1].text);
  const vagueReview = runRulesOnlyReview(SAMPLE_REQUESTS[0].text);
  const bakeryScore = computeClarityScore(bakeryReview);
  const vagueScore = computeClarityScore(vagueReview);
  assert.ok(bakeryScore.score > vagueScore.score);
  assert.ok(bakeryScore.score >= 70);
  assert.ok(vagueScore.score < 50);

  // Decision heatmap covers all 13 website decisions
  const heatmap = buildDecisionHeatmap(bakeryReview);
  assert.equal(heatmap.length, 13);
  assert.equal(heatmap.find((c) => c.key === 'deadline').status, 'confirmed');
  assert.equal(heatmap.find((c) => c.key === 'budget').status, 'confirmed');
  assert.equal(heatmap.find((c) => c.key === 'hosting-domain').status, 'missing');

  // Mon-Sat working day math: 2026-01-23 (Fri) to 2026-01-27 (Tue)
  // Sat 24 (work), Sun 25 (off), Mon 26 (Republic Day holiday off), Tue 27 (work) => 2 working days
  const start = new Date(2026, 0, 23);
  const end = new Date(2026, 0, 27);
  assert.equal(countWorkingDays(start, end, ['2026-01-26']), 2);
  assert.equal(parseTargetDate('2026-01-20', start).getDate(), 20);

  // Deadline reality check on Bakery sample with refDate 2026-01-15 -> 4 working days (16, 17, 19, 20) for 7+ confirmed items => tight
  const reality = checkDeadlineReality(bakeryReview, ['2026-01-26'], new Date(2026, 0, 15));
  assert.equal(reality.status, 'tight');
  assert.equal(reality.workingDays, 4);

  // Expectation Gap Cards stamped "Possible readings, not facts" and excluded from Brief
  const gaps = buildGapCards(vagueReview.vagueTerms);
  assert.ok(gaps.length >= 2);
  for (const g of gaps) {
    assert.equal(g.disclaimer, 'Possible readings, not facts');
  }
  assert.equal(similarity('website', 'website'), 1);

  // User-edited brief preservation
  const editedBrief = vagueReview.brief.map((f) =>
    f.key === 'budget' ? { ...f, value: '₹40,000', provenance: 'user-added' } : f
  );
  const rebuilt = buildBriefFromReview(vagueReview.items, vagueReview.projectType, editedBrief);
  assert.equal(rebuilt.find((f) => f.key === 'budget').value, '₹40,000');
  assert.equal(rebuilt.find((f) => f.key === 'budget').provenance, 'user-added');

  // Checklist & Questions preservation
  const customChecklist = buildChecklistFromReview(vagueReview.items, [
    { id: 'manual-1', text: 'Custom task', done: true, verified: false },
  ]);
  assert.ok(customChecklist.some((c) => c.id === 'manual-1' && c.verified === false));
  const customQuestions = buildQuestionsFromReview(vagueReview.items, [
    { id: 'custom-q', text: 'Do you need analytics?', priority: 3 },
  ]);
  assert.ok(customQuestions.some((q) => q.id === 'custom-q'));
});
