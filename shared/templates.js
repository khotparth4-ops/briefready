/**
 * Project-type decision templates (all 33 decision keys across COMMON + 5 project types)
 * and strict ReviewItem-only coverage checking (never raw regex against rawText).
 */

/** @type {ReadonlyArray<import('./types.js').TemplateDecision>} */
export const COMMON_DECISIONS = Object.freeze([
  {
    key: 'deadline',
    category: 'deadline',
    label: 'Exact deadline / launch date',
    priority: 1,
    reason: 'No confirmed launch date means scheduling and rush fees are unsettled.',
    question: 'What exact target date do you need this completed by?',
  },
  {
    key: 'budget',
    category: 'budget',
    label: 'Budget / fee range',
    priority: 1,
    reason: 'Without a budget range, scope depth cannot be calibrated.',
    question: 'Do you have an approved budget range in mind for this project?',
  },
  {
    key: 'content-owner',
    category: 'responsibility',
    label: 'Who provides text, photos & assets',
    priority: 2,
    reason: 'Waiting on copy or images is the #1 cause of project delays.',
    question: 'Will you provide all text, photos, and branding assets, or should we create them?',
  },
  {
    key: 'revisions',
    category: 'constraint',
    label: 'Number of revision rounds',
    priority: 3,
    reason: 'Uncapped revisions create open-ended scope creep.',
    question: 'Are 2 structured rounds of revisions included before final sign-off?',
  },
  {
    key: 'approver',
    category: 'responsibility',
    label: 'Final decision-maker / approver',
    priority: 3,
    reason: 'Late stakeholder feedback can undo approved work.',
    question: 'Who will be the single point of contact for final approvals?',
  },
  {
    key: 'done-definition',
    category: 'done-definition',
    label: 'Definition of done / handover criteria',
    priority: 2,
    reason: 'Clear launch and handover criteria prevent disputes at completion.',
    question:
      'What exact deliverable marks the project 100% complete (e.g., live on your domain or source files handed over)?',
  },
]);

/** @type {Readonly<Record<import('./types.js').ProjectType, ReadonlyArray<import('./types.js').TemplateDecision>>>} */
export const PROJECT_TEMPLATES = Object.freeze({
  website: Object.freeze([
    {
      key: 'pages',
      category: 'page',
      label: 'Complete list of pages',
      priority: 1,
      reason: 'Page count and structure directly determine build effort.',
      question: 'Which exact pages do you need (e.g., Home, About, Services, Contact)?',
    },
    {
      key: 'features',
      category: 'feature',
      label: 'Interactive features (forms, payments, login)',
      priority: 3,
      reason: 'Forms, payments, and user accounts require backend setup.',
      question: 'Do you need contact forms, online payments, booking, or user login?',
    },
    {
      key: 'hosting-domain',
      category: 'responsibility',
      label: 'Domain & hosting ownership',
      priority: 3,
      reason: 'Someone must purchase and renew the domain and web hosting.',
      question: 'Do you already own a domain and hosting, or should we help set those up?',
    },
    {
      key: 'reference-sites',
      category: 'design',
      label: 'Reference websites for visual style',
      priority: 3,
      reason: 'Examples align visual taste before layout work starts.',
      question: 'Can you share 2-3 websites whose look and feel you like?',
    },
    {
      key: 'languages',
      category: 'content',
      label: 'Website language(s)',
      priority: 3,
      reason: 'Multilingual sites require extra templates and translated copy.',
      question: 'Will the website be in English only, or additional languages too?',
    },
    {
      key: 'mobile-support',
      category: 'platform',
      label: 'Mobile & device support',
      priority: 3,
      reason: 'Mobile breakpoints and target devices need explicit confirmation.',
      question: 'Should we optimize primarily for mobile phones as well as desktop browsers?',
    },
    {
      key: 'maintenance',
      category: 'constraint',
      label: 'Post-launch maintenance & updates',
      priority: 3,
      reason: 'Ongoing edits and backups are separate from initial build.',
      question: 'Will you manage updates yourself after launch, or do you want a maintenance plan?',
    },
  ]),
  'mobile-app': Object.freeze([
    {
      key: 'platforms',
      category: 'platform',
      label: 'Target OS (Android, iOS, or both)',
      priority: 1,
      reason: 'Building for both iOS and Android changes architecture and testing.',
      question: 'Do you need Android only, iOS only, or both platforms?',
    },
    {
      key: 'login',
      category: 'feature',
      label: 'User authentication / login method',
      priority: 3,
      reason: 'OTP, email, or social login requires third-party service setup.',
      question: 'How should users log in (phone OTP, email/password, Google, or no login)?',
    },
    {
      key: 'admin-panel',
      category: 'feature',
      label: 'Admin dashboard for managing data',
      priority: 3,
      reason: 'Managing orders, users, or products requires a separate web admin panel.',
      question: 'Do you need a web admin panel to manage listings, orders, and users?',
    },
    {
      key: 'payments',
      category: 'feature',
      label: 'In-app payments / UPI / gateway',
      priority: 3,
      reason: 'Payment gateways require merchant KYC and compliance testing.',
      question: 'Will users pay inside the app (UPI/cards), or pay offline/cash on delivery?',
    },
    {
      key: 'store-publishing',
      category: 'responsibility',
      label: 'Google Play / Apple App Store accounts',
      priority: 3,
      reason: 'Store developer fees and compliance approvals belong to the app owner.',
      question: 'Do you already have Google Play / Apple Developer accounts for publishing?',
    },
  ]),
  'logo-branding': Object.freeze([
    {
      key: 'concepts',
      category: 'deliverable',
      label: 'Number of initial logo concepts',
      priority: 1,
      reason: 'Exploration breadth drives design hours.',
      question: 'How many distinct initial logo concepts would you like to review (e.g., 2 or 3)?',
    },
    {
      key: 'file-formats',
      category: 'deliverable',
      label: 'Required file formats (SVG, AI, PNG, PDF)',
      priority: 3,
      reason: 'Print vs. social media requires vector and transparent raster exports.',
      question:
        'Which final file formats do you need (vector SVG/AI/PDF, transparent PNG, social avatars)?',
    },
    {
      key: 'colors',
      category: 'design',
      label: 'Colour preferences or restrictions',
      priority: 3,
      reason: 'Known brand colours avoid off-target palettes.',
      question: 'Are there specific colours you love or want to avoid?',
    },
    {
      key: 'usage-channels',
      category: 'platform',
      label: 'Primary usage (packaging, signage, social, web)',
      priority: 3,
      reason: 'Embroidery, signage, and favicons need simplified lockups.',
      question:
        'Where will the logo appear most (website, product packaging, shop signage, social media)?',
    },
    {
      key: 'brand-spelling',
      category: 'content',
      label: 'Exact brand name spelling & tagline',
      priority: 3,
      reason: 'Capitalization and tagline wording must be locked before sketching.',
      question: 'What is the exact spelling, capitalization, and optional tagline for the logo?',
    },
  ]),
  video: Object.freeze([
    {
      key: 'length',
      category: 'deliverable',
      label: 'Target video length / duration',
      priority: 1,
      reason: 'A 30-second reel and a 10-minute explainer have very different editing effort.',
      question: 'What is the target duration of the finished video?',
    },
    {
      key: 'aspect-ratio',
      category: 'platform',
      label: 'Aspect ratio (16:9 YouTube vs 9:16 Reels)',
      priority: 3,
      reason: 'Vertical and horizontal framing cannot simply be cropped without re-layout.',
      question: 'Which aspect ratio do you need (9:16 vertical for Reels/Shorts, or 16:9 widescreen)?',
    },
    {
      key: 'voiceover',
      category: 'content',
      label: 'Voice-over & subtitles requirement',
      priority: 3,
      reason: 'Script recording and captions add production steps.',
      question: 'Does the video need a voice-over track and burned-in captions?',
    },
    {
      key: 'music-rights',
      category: 'constraint',
      label: 'Licensed background music',
      priority: 3,
      reason: 'Commercial platforms mute copyrighted tracks.',
      question: 'Should we use royalty-free licensed music suitable for commercial ads?',
    },
    {
      key: 'raw-footage',
      category: 'responsibility',
      label: 'Raw footage / stock media provider',
      priority: 3,
      reason: 'Editing cannot begin until footage or stock budget is settled.',
      question: 'Will you supply all raw video clips, or should we source stock footage?',
    },
  ]),
  'content-writing': Object.freeze([
    {
      key: 'word-count',
      category: 'deliverable',
      label: 'Target word count per piece',
      priority: 1,
      reason: '500-word posts vs. 2,000-word guides require different research depth.',
      question: 'What approximate word count are you expecting per piece?',
    },
    {
      key: 'tone',
      category: 'design',
      label: 'Brand voice and tone',
      priority: 3,
      reason: 'Formal corporate copy differs sharply from conversational social copy.',
      question: 'What tone fits your brand best (formal, conversational, authoritative, playful)?',
    },
    {
      key: 'piece-count',
      category: 'deliverable',
      label: 'Number of articles / pages / pieces',
      priority: 1,
      reason: 'Total piece count sets the writing schedule.',
      question: 'How many total pieces or pages of copy do you need written?',
    },
    {
      key: 'research-owner',
      category: 'responsibility',
      label: 'Subject-matter notes / source material',
      priority: 3,
      reason: 'Technical or product accuracy relies on client briefs or interviews.',
      question: 'Will you share product notes/references, or should we do independent desk research?',
    },
    {
      key: 'seo-keywords',
      category: 'feature',
      label: 'Target SEO keywords',
      priority: 3,
      reason: 'Search optimization requires an agreed keyword list upfront.',
      question: 'Do you have target SEO keywords to include, or is this purely for readers?',
    },
  ]),
  other: Object.freeze([]),
});

/** Returns the ordered list of TemplateDecisions for a given project type. */
export function getTemplateDecisions(projectType) {
  const specific = PROJECT_TEMPLATES[projectType] || [];
  return [...COMMON_DECISIONS, ...specific];
}

/**
 * Checks whether a specific template decision key is covered by confirmed or unclear ReviewItems.
 * Never checks rawText directly, avoiding false suppressions.
 */
export function isDecisionCovered(decisionKey, items) {
  if (!Array.isArray(items) || items.length === 0) return false;
  return Boolean(findCoveringItem(decisionKey, items));
}

/** Finds the first confirmed or unclear ReviewItem that covers a given template decision key. */
export function findCoveringItem(decisionKey, items) {
  if (!Array.isArray(items)) return null;
  const active = items.filter(
    (it) => it && (it.status === 'confirmed' || it.status === 'unclear') && it.verified === true
  );

  // Prefer confirmed items over unclear items when multiple items cover the same decision
  const ordered = [
    ...active.filter((it) => it.status === 'confirmed'),
    ...active.filter((it) => it.status === 'unclear'),
  ];

  for (const it of ordered) {
    if (it.templateKey && it.templateKey === decisionKey) return it;
    const text = `${it.summary || ''} ${it.quote ? it.quote.text : ''}`.toLowerCase();

    switch (decisionKey) {
      // COMMON_DECISIONS (6)
      case 'deadline':
        if (it.category === 'deadline') return it;
        break;
      case 'budget':
        if (it.category === 'budget') return it;
        break;
      case 'content-owner':
        if (
          (it.category === 'responsibility' || it.category === 'content') &&
          /\b(content|photos?|images?|text|copy|assets?|media|hum\s+denge|provide|send|share|supply)\b/.test(text)
        ) {
          return it;
        }
        break;
      case 'revisions':
        if (/\brevisions?\b|\brounds?\s+of\s+(?:changes|edits|feedback)\b/.test(text)) return it;
        break;
      case 'approver':
        if (
          it.category === 'responsibility' &&
          /\b(approv(?:e|al|er)|sign[\s-]?off|decision[\s-]?maker|stakeholder)\b/.test(text)
        ) {
          return it;
        }
        break;
      case 'done-definition':
        if (
          it.category === 'done-definition' ||
          /\b(definition\s+of\s+done|handover|sign[\s-]?off|launch\s+criteria|complete\s+when)\b/.test(text)
        ) {
          return it;
        }
        break;

      // website (7)
      case 'pages':
        if (it.category === 'page') return it;
        break;
      case 'features':
        if (it.category === 'feature') return it;
        break;
      case 'hosting-domain':
        if (/\b(domain|hosting|server|cpanel|godaddy|vercel|netlify|dns)\b/.test(text)) return it;
        break;
      case 'reference-sites':
        if (
          it.category === 'design' &&
          /\b(reference|inspiration|example\s+site|like\s+[a-z0-9]|url|https?:\/\/)\b/.test(text)
        ) {
          return it;
        }
        break;
      case 'languages':
        if (
          /\b(english|hindi|marathi|tamil|gujarati|bengali|arabic|spanish|french|multilingual|bilingual|languages?)\b/.test(
            text
          )
        ) {
          return it;
        }
        break;
      case 'mobile-support':
        if (/\b(responsive|mobile[\s-]?friendly|mobile\s+support|tablet|desktop|breakpoints?)\b/.test(text)) {
          return it;
        }
        break;
      case 'maintenance':
        if (/\b(maintenance|ongoing\s+updates?|post[\s-]?launch|care\s+plan|amc|support\s+plan)\b/.test(text)) {
          return it;
        }
        break;

      // mobile-app (5)
      case 'platforms':
        if (it.category === 'platform' || /\b(android|ios|iphone|ipad|both\s+platforms?)\b/.test(text)) {
          return it;
        }
        break;
      case 'login':
        if (/\b(login|log\s+in|sign[\s-]?in|auth(?:entication)?|otp|google\s+sign)\b/.test(text)) return it;
        break;
      case 'admin-panel':
        if (/\b(admin\s+panel|admin\s+dashboard|back[\s-]?office|cms\s+dashboard)\b/.test(text)) return it;
        break;
      case 'payments':
        if (/\b(payments?|upi|razorpay|stripe|checkout|cash\s+on\s+delivery|cod|gateways?)\b/.test(text)) return it;
        break;
      case 'store-publishing':
        if (/\b(play\s+store|app\s+store|developer\s+account|store\s+publishing|publish(?:ing)?)\b/.test(text)) {
          return it;
        }
        break;

      // logo-branding (5)
      case 'concepts':
        if (/\b(\d+\s*(?:concepts?|options?|directions?)|concepts?|options?)\b/.test(text)) return it;
        break;
      case 'file-formats':
        if (/\b(svg|png|pdf|eps|ai\b|vector|source\s+files?|file\s+formats?)\b/.test(text)) return it;
        break;
      case 'colors':
        if (/\b(colou?rs?|palette|navy|gold|pastel|monochrome|black\s+and\s+white)\b/.test(text)) return it;
        break;
      case 'usage-channels':
        if (/\b(packaging|signage|print|embroidery|social\s+media|merch|business\s+cards?|usage)\b/.test(text)) {
          return it;
        }
        break;
      case 'brand-spelling':
        if (/\b(brand\s+name|spelling|tagline|wordmark|capitalization)\b/.test(text)) return it;
        break;

      // video (5)
      case 'length':
        if (/\b(\d+\s*(?:sec(?:ond)?s?|min(?:ute)?s?)|duration|length)\b/.test(text)) return it;
        break;
      case 'aspect-ratio':
        if (/\b(16:9|9:16|1:1|4:5|vertical|horizontal|landscape|portrait|aspect\s+ratio)\b/.test(text)) return it;
        break;
      case 'voiceover':
        if (/\b(voice[\s-]?over|narration|subtitles?|captions?)\b/.test(text)) return it;
        break;
      case 'music-rights':
        if (/\b(music|bgm|soundtrack|royalty[\s-]?free|licensed\s+audio)\b/.test(text)) return it;
        break;
      case 'raw-footage':
        if (/\b(raw\s+footage|clips?|stock\s+footage|shoot|b[\s-]?roll)\b/.test(text)) return it;
        break;

      // content-writing (5)
      case 'word-count':
        if (/\b(\d+\s*words?|word\s+count)\b/.test(text)) return it;
        break;
      case 'tone':
        if (/\b(tone|voice|formal|conversational|playful|authoritative|friendly\s+tone)\b/.test(text)) return it;
        break;
      case 'piece-count':
        if (/\b(\d+\s*(?:articles?|posts?|pieces?|blogs?|pages?)|piece\s+count)\b/.test(text)) return it;
        break;
      case 'research-owner':
        if (/\b(research|notes|source\s+material|interviews?|references?)\b/.test(text)) return it;
        break;
      case 'seo-keywords':
        if (/\b(seo|keywords?|search\s+terms?|meta\s+tags?)\b/.test(text)) return it;
        break;

      default:
        break;
    }
  }

  return null;
}

/** Generates Missing ReviewItems for every template decision not covered by existingItems. */
export function generateMissingItems(projectType, existingItems) {
  const decisions = getTemplateDecisions(projectType);
  const missing = [];

  for (const dec of decisions) {
    if (!isDecisionCovered(dec.key, existingItems)) {
      missing.push({
        id: `tpl-${dec.key}`,
        category: dec.category,
        status: 'missing',
        summary: `Missing: ${dec.label}`,
        reason: dec.reason,
        question: dec.question,
        priority: dec.priority,
        source: 'template',
        verified: false,
        templateKey: dec.key,
      });
    }
  }

  return missing;
}
