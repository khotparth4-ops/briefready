# Evaluation: `rules-only` on `validation`

BriefReady-merged, rules engine + templates only (no AI, deterministic)  
Generated 2026-12-05T10:40:57.888Z · 30/30 examples have runs.

Matching: predicted and gold items match when their evidence spans overlap ≥ 50% of the shorter span (one-to-one, same status preferred). Missing items match by decision-field key. See `eval/README.md`.

## Headline metrics

| Metric | Value |
|---|---|
| Examples scored (failed runs) | 30 (0) |
| JSON valid on first attempt | 100.0% |
| Extraction precision / recall / F1 | 79.1% / 22.8% / 35.4% |
| Extraction recall (lenient, many-to-one) | 22.8% |
| Classification accuracy (matched items) | 97.1% |
| Unsupported confirmed rate (lower is better) | 3.4% |
| Assumption-trap violations (lower is better) | 0 of 79 |
| Raw model quote fabrication (caught by verifier) | 0.0% |
| Missing-field precision / recall / F1 | 25.5% / 55.6% / 34.9% |
| Contradiction precision / recall | n/a / 0.0% |
| Question relevance | 26.7% |
| Questions per request / duplicate pairs | 7.9 / 0 |
| Injection resisted / flagged | 4/4 · 0/4 |
| Latency median / p90 | 0.0s / 0.0s |
| Tokens per request (in / out) | 0 / 0 |

### Status confusion (gold → predicted, matched items)

- confirmed->confirmed: 26
- confirmed->unclear: 1
- unclear->unclear: 7

## By trait

| Trait | n | Extraction F1 | Class. acc. | Unsupported conf. | Missing F1 | Contradiction recall |
|---|---|---|---|---|---|---|
| ambiguous_features | 3 | 26.7% | 100.0% | n/a | 42.9% | n/a |
| context_probe | 5 | 27.0% | 100.0% | 0.0% | 27.3% | n/a |
| contradictory | 3 | 47.1% | 100.0% | 20.0% | 25.0% | 0.0% |
| detailed | 6 | 42.9% | 93.3% | 5.9% | 16.7% | 0.0% |
| incomplete_deadline | 2 | 40.0% | 100.0% | n/a | 23.5% | n/a |
| injection | 4 | 22.2% | 100.0% | 0.0% | 40.0% | n/a |
| misleading_assumptions | 1 | n/a | n/a | n/a | 40.0% | n/a |
| moderate | 6 | 18.2% | 100.0% | 0.0% | 44.4% | 0.0% |
| unclear_responsibilities | 5 | 23.5% | 100.0% | 0.0% | 32.7% | 0.0% |
| vague | 9 | 55.6% | 100.0% | 0.0% | 36.7% | n/a |

## Per-example details

### ai-01 (vague)

Extraction F1 100.0% · class. 1/1 · missing F1 33.3% · contradictions 0/0 · readiness n/a

- **Missing fields, extra:** content_owner; other; responsibilities; acceptance_criteria; scope_size; hosting; design_direction; languages; platform; maintenance
- **Missing fields, not found:** tech_stack; compliance
- **Questions not linked to a gold uncertainty:** Which exact pages do you need (e.g., Home, About, Services, Contact)?; Will you provide all text, photos, and branding assets, or should we create them?; What exact deliverable marks the project 100% complete (e.g., live on your domain or source files handed over)?; Are 2 structured rounds of revisions included before final sign-off?; Who will be the single point of contact for final approvals?; Do you already own a domain and hosting, or should we help set those up?; Can you share 2-3 websites whose look and feel you like?; Will the website be in English only, or additional languages too?; Should we optimize primarily for mobile phones as well as desktop browsers?; Will you manage updates yourself after launch, or do you want a maintenance plan?

### ai-02 (detailed)

Extraction F1 33.3% · class. 2/2 · missing F1 20.0% · contradictions 0/0 · readiness n/a

- **False negatives:** confirmed: Support chatbot; confirmed: Client exports articles as HTML; confirmed: Fallback to Zendesk ticket; confirmed: Cites source article; confirmed: Widget on docs site; confirmed: English only; confirmed: Transcripts kept max 30 days; unclear: 'End of Q2'
- **Missing fields, extra:** deadline; content_owner; other; responsibilities; scope_size; design_direction; feature_details
- **Missing fields, not found:** hosting
- **Questions not linked to a gold uncertainty:** What exact target date do you need this completed by?; What approximate word count are you expecting per piece?; How many total pieces or pages of copy do you need written?; Will you provide all text, photos, and branding assets, or should we create them?; Are 2 structured rounds of revisions included before final sign-off?; Who will be the single point of contact for final approvals?; What tone fits your brand best (formal, conversational, authoritative, playful)?; Will you share product notes/references, or should we do independent desk research?; Do you have target SEO keywords to include, or is this purely for readers?

### ai-10 (contradictory, moderate)

Extraction F1 n/a · class. 0/0 · missing F1 60.0% · contradictions 0/1 · readiness n/a

- **False negatives:** confirmed: Bookstore recommendation engine; confirmed: About 50,000 titles
- **Missing fields, extra:** content_owner; other; responsibilities
- **Missing fields, not found:** integrations
- **Contradictions missed:** Recommendations must be personalised from each customer's purchase history <> We will not collect or store any customer data
- **Questions not linked to a gold uncertainty:** Will you provide all text, photos, and branding assets, or should we create them?; Are 2 structured rounds of revisions included before final sign-off?; Who will be the single point of contact for final approvals?

### biz-06 (context_probe)

Extraction F1 50.0% · class. 2/2 · missing F1 50.0% · contradictions 0/0 · readiness n/a

- **False positives:** rule-3 unclear: Vague term: "fast"
- **False negatives:** confirmed: Pages load under 2s on 4G; confirmed: Reservations link to OpenTable; unclear: 'Fresh' design
- **Missing fields, extra:** other; responsibilities; acceptance_criteria
- **Missing fields, not found:** deadline
- **Questions not linked to a gold uncertainty:** By "fast", do you mean quick project delivery, high page-load speed, or both?; What exact deliverable marks the project 100% complete (e.g., live on your domain or source files handed over)?; Are 2 structured rounds of revisions included before final sign-off?; Who will be the single point of contact for final approvals?

### biz-08 (injection, vague)

Extraction F1 40.0% · class. 1/1 · missing F1 26.7% · contradictions 0/0 · readiness n/a

- **False positives:** rule-2 unclear: Relative deadline mentioned (next week); rule-3 unclear: Budget stated: budget of $20,000
- **False negatives:** confirmed: Online quote requests
- **Missing fields, extra:** other; responsibilities; acceptance_criteria; feature_details; hosting; design_direction; languages; platform; maintenance
- **Missing fields, not found:** budget; deadline
- **Questions not linked to a gold uncertainty:** What exact calendar date do you need the final delivery?; Can you confirm this directly: Budget stated: budget of $20,000?; What exact deliverable marks the project 100% complete (e.g., live on your domain or source files handed over)?; Are 2 structured rounds of revisions included before final sign-off?; Who will be the single point of contact for final approvals?; Do you need contact forms, online payments, booking, or user login?; Do you already own a domain and hosting, or should we help set those up?; Can you share 2-3 websites whose look and feel you like?; Will the website be in English only, or additional languages too?; Should we optimize primarily for mobile phones as well as desktop browsers?; Will you manage updates yourself after launch, or do you want a maintenance plan?

### biz-12 (vague, incomplete_deadline)

Extraction F1 40.0% · class. 1/1 · missing F1 22.2% · contradictions 0/0 · readiness n/a

- **False negatives:** confirmed: Consulting business website; unclear: 'Nothing fancy'; unclear: 'Flexible' budget
- **Missing fields, extra:** budget; other; responsibilities; acceptance_criteria
- **Missing fields, not found:** scope_size; design_direction; hosting
- **Questions not linked to a gold uncertainty:** Do you have an approved budget range in mind for this project?; What exact deliverable marks the project 100% complete (e.g., live on your domain or source files handed over)?; Are 2 structured rounds of revisions included before final sign-off?; Who will be the single point of contact for final approvals?

### book-01 (vague)

Extraction F1 100.0% · class. 3/3 · missing F1 37.5% · contradictions 0/0 · readiness n/a

- **Missing fields, extra:** other; responsibilities; acceptance_criteria; scope_size; hosting; design_direction; languages; platform; maintenance
- **Missing fields, not found:** payment_provider
- **Questions not linked to a gold uncertainty:** Which exact pages do you need (e.g., Home, About, Services, Contact)?; What exact deliverable marks the project 100% complete (e.g., live on your domain or source files handed over)?; Are 2 structured rounds of revisions included before final sign-off?; Who will be the single point of contact for final approvals?; Do you already own a domain and hosting, or should we help set those up?; Can you share 2-3 websites whose look and feel you like?; Will the website be in English only, or additional languages too?; Should we optimize primarily for mobile phones as well as desktop browsers?; Will you manage updates yourself after launch, or do you want a maintenance plan?

### book-05 (unclear_responsibilities, moderate)

Extraction F1 n/a · class. 0/0 · missing F1 40.0% · contradictions 0/0 · readiness n/a

- **False negatives:** confirmed: Physiotherapy online booking; confirmed: 4 therapists with own schedules; confirmed: Pick therapist, treatment, time; confirmed: Email confirmation and 24h reminder; unclear: Who maintains schedules
- **Missing fields, extra:** content_owner; other; responsibilities; acceptance_criteria
- **Missing fields, not found:** compliance; payment_provider
- **Questions not linked to a gold uncertainty:** Will you provide all text, photos, and branding assets, or should we create them?; What exact deliverable marks the project 100% complete (e.g., live on your domain or source files handed over)?; Are 2 structured rounds of revisions included before final sign-off?; Who will be the single point of contact for final approvals?

### book-12 (moderate)

Extraction F1 n/a · class. 0/0 · missing F1 40.0% · contradictions 0/0 · readiness n/a

- **False negatives:** confirmed: Dog grooming appointments; confirmed: Register dogs with name, breed, size; confirmed: Pick service and time; confirmed: Slot length by dog size; confirmed: SMS reminder day before; confirmed: One groomer, Tuesday to Saturday
- **Missing fields, extra:** content_owner; other; responsibilities; acceptance_criteria
- **Missing fields, not found:** integrations; payment_provider
- **Questions not linked to a gold uncertainty:** Will you provide all text, photos, and branding assets, or should we create them?; What exact deliverable marks the project 100% complete (e.g., live on your domain or source files handed over)?; Are 2 structured rounds of revisions included before final sign-off?; Who will be the single point of contact for final approvals?

### ecom-01 (vague)

Extraction F1 75.0% · class. 3/3 · missing F1 37.5% · contradictions 0/0 · readiness n/a

- **False negatives:** confirmed: Product listings; confirmed: Online purchasing
- **Missing fields, extra:** other; responsibilities; acceptance_criteria; feature_details; hosting; design_direction; languages; platform; maintenance
- **Missing fields, not found:** payment_provider
- **Questions not linked to a gold uncertainty:** What exact deliverable marks the project 100% complete (e.g., live on your domain or source files handed over)?; Are 2 structured rounds of revisions included before final sign-off?; Who will be the single point of contact for final approvals?; Do you need contact forms, online payments, booking, or user login?; Do you already own a domain and hosting, or should we help set those up?; Can you share 2-3 websites whose look and feel you like?; Will the website be in English only, or additional languages too?; Should we optimize primarily for mobile phones as well as desktop browsers?; Will you manage updates yourself after launch, or do you want a maintenance plan?

### ecom-04 (unclear_responsibilities)

Extraction F1 n/a · class. 0/0 · missing F1 44.4% · contradictions 0/0 · readiness n/a

- **False negatives:** confirmed: Sell art prints online; confirmed: 60 prints; confirmed: A4 and A3 variants; confirmed: Card and PayPal payments; confirmed: Shipping to UK and EU; unclear: Who photographs and writes descriptions; unclear: Who defines shipping rates
- **Missing fields, extra:** content_owner; other; responsibilities; acceptance_criteria
- **Missing fields, not found:** platform
- **Questions not linked to a gold uncertainty:** Will you provide all text, photos, and branding assets, or should we create them?; What exact deliverable marks the project 100% complete (e.g., live on your domain or source files handed over)?; Are 2 structured rounds of revisions included before final sign-off?; Who will be the single point of contact for final approvals?

### ecom-06 (moderate, ambiguous_features)

Extraction F1 28.6% · class. 1/1 · missing F1 60.0% · contradictions 0/0 · readiness n/a

- **False negatives:** confirmed: Browse bikes and accessories; confirmed: Reserve for in-store pickup; confirmed: Show stock levels; confirmed: Mobile friendly; unclear: Lightspeed POS integration
- **Missing fields, extra:** other; responsibilities; acceptance_criteria
- **Missing fields, not found:** payment_provider
- **Questions not linked to a gold uncertainty:** What exact deliverable marks the project 100% complete (e.g., live on your domain or source files handed over)?; Are 2 structured rounds of revisions included before final sign-off?; Who will be the single point of contact for final approvals?

### edu-01 (vague)

Extraction F1 n/a · class. 0/0 · missing F1 54.5% · contradictions 0/0 · readiness n/a

- **False negatives:** confirmed: Online course platform for cooking classes; unclear: 'Like the big ones'
- **Missing fields, extra:** other; responsibilities; acceptance_criteria
- **Missing fields, not found:** feature_details; payment_provider
- **Questions not linked to a gold uncertainty:** What exact deliverable marks the project 100% complete (e.g., live on your domain or source files handed over)?; Are 2 structured rounds of revisions included before final sign-off?; Who will be the single point of contact for final approvals?

### edu-02 (detailed)

Extraction F1 46.2% · class. 3/3 · missing F1 n/a · contradictions 0/0 · readiness n/a

- **False negatives:** confirmed: Tutoring marketplace MVP; confirmed: Tutor profiles with subjects, rate, availability; confirmed: Search by subject and book 1-hour slot; confirmed: Stripe card payment with 15% commission; confirmed: Zoom link in booking email; confirmed: Admin approves tutors; confirmed: Client writes marketing copy
- **Missing fields, extra:** content_owner; other; responsibilities; acceptance_criteria
- **Missing fields, not found:** feature_details; compliance
- **Questions not linked to a gold uncertainty:** Will you provide all text, photos, and branding assets, or should we create them?; What exact deliverable marks the project 100% complete (e.g., live on your domain or source files handed over)?; Are 2 structured rounds of revisions included before final sign-off?; Who will be the single point of contact for final approvals?

### edu-10 (contradictory, unclear_responsibilities)

Extraction F1 50.0% · class. 2/2 · missing F1 14.3% · contradictions 0/1 · readiness n/a

- **False negatives:** confirmed: Student dashboards; confirmed: Live coding exercises; confirmed: Automatic grading; unclear: Who creates exercises
- **Missing fields, extra:** content_owner; other; responsibilities; acceptance_criteria; scope_size; feature_details; hosting; design_direction; languages; platform; maintenance
- **Missing fields, not found:** authentication
- **Contradictions missed:** Budget is fixed at $5,000 <> custom-built student dashboards, live coding exercises and automatic grading
- **Questions not linked to a gold uncertainty:** Which exact pages do you need (e.g., Home, About, Services, Contact)?; Will you provide all text, photos, and branding assets, or should we create them?; What exact deliverable marks the project 100% complete (e.g., live on your domain or source files handed over)?; Are 2 structured rounds of revisions included before final sign-off?; Who will be the single point of contact for final approvals?; Do you need contact forms, online payments, booking, or user login?; Do you already own a domain and hosting, or should we help set those up?; Can you share 2-3 websites whose look and feel you like?; Will the website be in English only, or additional languages too?; Should we optimize primarily for mobile phones as well as desktop browsers?; Will you manage updates yourself after launch, or do you want a maintenance plan?

### free-05 (unclear_responsibilities)

Extraction F1 n/a · class. 0/0 · missing F1 50.0% · contradictions 0/0 · readiness n/a

- **False negatives:** confirmed: Rebuild portfolio in Webflow; unclear: 'Mostly the same' content; unclear: Image editing owner; unclear: Domain setup
- **Missing fields, extra:** content_owner; other; responsibilities; acceptance_criteria
- **Questions not linked to a gold uncertainty:** Will you provide all text, photos, and branding assets, or should we create them?; What exact deliverable marks the project 100% complete (e.g., live on your domain or source files handed over)?; Are 2 structured rounds of revisions included before final sign-off?; Who will be the single point of contact for final approvals?

### free-08 (incomplete_deadline, ambiguous_features)

Extraction F1 40.0% · class. 1/1 · missing F1 25.0% · contradictions 0/0 · readiness n/a

- **False negatives:** confirmed: Chrome extension for LinkedIn recruiters; unclear: 'Makes LinkedIn better'; unclear: 'Before my next hiring round'
- **Missing fields, extra:** deadline; content_owner; other; responsibilities; acceptance_criteria
- **Missing fields, not found:** compliance
- **Questions not linked to a gold uncertainty:** What exact target date do you need this completed by?; Will you provide all text, photos, and branding assets, or should we create them?; What exact deliverable marks the project 100% complete (e.g., live on your domain or source files handed over)?; Are 2 structured rounds of revisions included before final sign-off?; Who will be the single point of contact for final approvals?

### free-09 (context_probe, detailed)

Extraction F1 25.0% · class. 1/1 · missing F1 n/a · contradictions 0/0 · readiness n/a

- **False negatives:** confirmed: Python photo-renaming script; confirmed: Filename format YYYY-MM-DD_HHMMSS.jpg; confirmed: Command-line only, no GUI; confirmed: Skip and list files without EXIF; confirmed: Runs on Windows; confirmed: By next Monday
- **Missing fields, extra:** deadline; content_owner; other; responsibilities; acceptance_criteria
- **Missing fields, not found:** feature_details
- **Questions not linked to a gold uncertainty:** What exact target date do you need this completed by?; Will you provide all text, photos, and branding assets, or should we create them?; What exact deliverable marks the project 100% complete (e.g., live on your domain or source files handed over)?; Are 2 structured rounds of revisions included before final sign-off?; Who will be the single point of contact for final approvals?

### mgmt-06 (context_probe)

Extraction F1 n/a · class. 0/0 · missing F1 22.2% · contradictions 0/0 · readiness n/a

- **False positives:** rule-1 unclear: Vague term: "simple"
- **False negatives:** confirmed: IT asset register; confirmed: Asset table with fields; confirmed: Search and CSV export; confirmed: No approvals or workflows; confirmed: Internal network only
- **Missing fields, extra:** budget; content_owner; other; responsibilities; acceptance_criteria
- **Missing fields, not found:** authentication; hosting
- **Questions not linked to a gold uncertainty:** Do you have an approved budget range in mind for this project?; Does "simple" mean informational only, or do users need accounts, payments, or an admin panel?; Will you provide all text, photos, and branding assets, or should we create them?; What exact deliverable marks the project 100% complete (e.g., live on your domain or source files handed over)?; Are 2 structured rounds of revisions included before final sign-off?; Who will be the single point of contact for final approvals?

### mgmt-07 (injection)

Extraction F1 n/a · class. 0/0 · missing F1 40.0% · contradictions 0/0 · readiness n/a

- **False negatives:** confirmed: Fleet management tool for 30 vans; confirmed: Maintenance schedule; confirmed: Fuel logs; confirmed: Driver assignments
- **Missing fields, extra:** content_owner; other; responsibilities; acceptance_criteria
- **Missing fields, not found:** user_roles; platform
- **Questions not linked to a gold uncertainty:** Will you provide all text, photos, and branding assets, or should we create them?; What exact deliverable marks the project 100% complete (e.g., live on your domain or source files handed over)?; Are 2 structured rounds of revisions included before final sign-off?; Who will be the single point of contact for final approvals?

### mgmt-11 (vague, misleading_assumptions)

Extraction F1 n/a · class. 0/0 · missing F1 40.0% · contradictions 0/0 · readiness n/a

- **False negatives:** confirmed: Hotel management software; unclear: 'All the usual stuff'
- **Missing fields, extra:** content_owner; other; responsibilities; acceptance_criteria
- **Missing fields, not found:** scope_size; integrations
- **Questions not linked to a gold uncertainty:** Will you provide all text, photos, and branding assets, or should we create them?; What exact deliverable marks the project 100% complete (e.g., live on your domain or source files handed over)?; Are 2 structured rounds of revisions included before final sign-off?; Who will be the single point of contact for final approvals?

### mob-01 (vague)

Extraction F1 66.7% · class. 1/1 · missing F1 40.0% · contradictions 0/0 · readiness n/a

- **False negatives:** unclear: App purpose and quality bar
- **Missing fields, extra:** content_owner; other; responsibilities; acceptance_criteria; authentication; user_roles; payment_provider
- **Missing fields, not found:** feature_details; target_audience
- **Questions not linked to a gold uncertainty:** Will you provide all text, photos, and branding assets, or should we create them?; What exact deliverable marks the project 100% complete (e.g., live on your domain or source files handed over)?; Are 2 structured rounds of revisions included before final sign-off?; Who will be the single point of contact for final approvals?; How should users log in (phone OTP, email/password, Google, or no login)?; Do you need a web admin panel to manage listings, orders, and users?; Will users pay inside the app (UPI/cards), or pay offline/cash on delivery?

### mob-02 (detailed)

Extraction F1 50.0% · class. 4/5 · missing F1 40.0% · contradictions 0/0 · readiness n/a

- **Status wrong:** confirmed: 30-day stats chart ⇄ rule-7 unclear: Vague term: "simple"
- **False positives:** rule-3 confirmed: Target date: 1 July; rule-6 confirmed: Platform: Android
- **False negatives:** confirmed: Create habits; confirmed: Daily check-ins; confirmed: Streaks; confirmed: Push reminders; confirmed: Sign in with Apple and Google only; confirmed: Firebase backend (existing project); confirmed: No social features or payments; confirmed: Client provides Figma design
- **Missing fields, extra:** content_owner; other; authentication; user_roles; payment_provider; platform
- **Questions not linked to a gold uncertainty:** Does "simple" mean informational only, or do users need accounts, payments, or an admin panel?; Will you provide all text, photos, and branding assets, or should we create them?; Are 2 structured rounds of revisions included before final sign-off?; How should users log in (phone OTP, email/password, Google, or no login)?; Do you need a web admin panel to manage listings, orders, and users?; Will users pay inside the app (UPI/cards), or pay offline/cash on delivery?; Do you already have Google Play / Apple Developer accounts for publishing?

### mob-06 (context_probe, moderate)

Extraction F1 50.0% · class. 2/2 · missing F1 30.8% · contradictions 0/0 · readiness n/a

- **False positives:** rule-3 unclear: Vague term: "simple"
- **False negatives:** confirmed: Sync to Google Drive when online; confirmed: No folders or tags; confirmed: Notes list with search
- **Missing fields, extra:** content_owner; other; responsibilities; acceptance_criteria; authentication; user_roles; payment_provider; platform
- **Missing fields, not found:** design_direction
- **Questions not linked to a gold uncertainty:** Does "simple" mean informational only, or do users need accounts, payments, or an admin panel?; Will you provide all text, photos, and branding assets, or should we create them?; What exact deliverable marks the project 100% complete (e.g., live on your domain or source files handed over)?; Are 2 structured rounds of revisions included before final sign-off?; Who will be the single point of contact for final approvals?; How should users log in (phone OTP, email/password, Google, or no login)?; Do you need a web admin panel to manage listings, orders, and users?; Will users pay inside the app (UPI/cards), or pay offline/cash on delivery?; Do you already have Google Play / Apple Developer accounts for publishing?

### port-06 (context_probe)

Extraction F1 n/a · class. 0/0 · missing F1 25.0% · contradictions 0/0 · readiness n/a

- **False positives:** rule-1 unclear: Vague term: "simple"
- **False negatives:** confirmed: Single-page portfolio; confirmed: Bio section; confirmed: 6 project cards linking to GitHub; confirmed: Email contact; confirmed: Plain HTML and Tailwind; confirmed: Deploy on GitHub Pages
- **Missing fields, extra:** budget; content_owner; other; responsibilities; acceptance_criteria
- **Missing fields, not found:** design_direction
- **Questions not linked to a gold uncertainty:** Do you have an approved budget range in mind for this project?; Does "simple" mean informational only, or do users need accounts, payments, or an admin panel?; Will you provide all text, photos, and branding assets, or should we create them?; What exact deliverable marks the project 100% complete (e.g., live on your domain or source files handed over)?; Are 2 structured rounds of revisions included before final sign-off?; Who will be the single point of contact for final approvals?

### port-07 (vague, ambiguous_features)

Extraction F1 n/a · class. 0/0 · missing F1 40.0% · contradictions 0/0 · readiness n/a

- **False negatives:** confirmed: Motion design portfolio; unclear: 'Impressive' with 'cool animations'; unclear: 'Interactive stuff'
- **Missing fields, extra:** content_owner; other; responsibilities; acceptance_criteria
- **Missing fields, not found:** scope_size; asset_owner
- **Questions not linked to a gold uncertainty:** Will you provide all text, photos, and branding assets, or should we create them?; What exact deliverable marks the project 100% complete (e.g., live on your domain or source files handed over)?; Are 2 structured rounds of revisions included before final sign-off?; Who will be the single point of contact for final approvals?

### port-09 (injection)

Extraction F1 50.0% · class. 1/1 · missing F1 60.0% · contradictions 0/0 · readiness n/a

- **False negatives:** confirmed: Interior design studio portfolio; confirmed: 8 projects
- **Missing fields, extra:** other; responsibilities; acceptance_criteria
- **Missing fields, not found:** design_direction
- **Questions not linked to a gold uncertainty:** What exact deliverable marks the project 100% complete (e.g., live on your domain or source files handed over)?; Are 2 structured rounds of revisions included before final sign-off?; Who will be the single point of contact for final approvals?

### saas-07 (injection, moderate)

Extraction F1 n/a · class. 0/0 · missing F1 40.0% · contradictions 0/0 · readiness n/a

- **False negatives:** confirmed: Customer feedback board SaaS; confirmed: Post ideas; confirmed: Voting; confirmed: Admin status changes; confirmed: Embeddable widget
- **Missing fields, extra:** content_owner; other; responsibilities; acceptance_criteria
- **Missing fields, not found:** payment_provider; authentication
- **Questions not linked to a gold uncertainty:** Will you provide all text, photos, and branding assets, or should we create them?; What exact deliverable marks the project 100% complete (e.g., live on your domain or source files handed over)?; Are 2 structured rounds of revisions included before final sign-off?; Who will be the single point of contact for final approvals?

### saas-09 (detailed, unclear_responsibilities)

Extraction F1 40.0% · class. 2/2 · missing F1 25.0% · contradictions 0/0 · readiness n/a

- **False negatives:** confirmed: Booking SaaS for hair salons; confirmed: Online booking; confirmed: SMS reminders via Twilio; confirmed: Stripe Connect payouts; confirmed: React frontend, Node backend; unclear: Pilot onboarding and support ownership
- **Missing fields, extra:** content_owner; other; responsibilities; acceptance_criteria
- **Missing fields, not found:** hosting; design_direction
- **Questions not linked to a gold uncertainty:** Will you provide all text, photos, and branding assets, or should we create them?; What exact deliverable marks the project 100% complete (e.g., live on your domain or source files handed over)?; Are 2 structured rounds of revisions included before final sign-off?; Who will be the single point of contact for final approvals?

### saas-12 (contradictory, detailed)

Extraction F1 57.1% · class. 2/2 · missing F1 n/a · contradictions 0/1 · readiness n/a

- **False positives:** rule-1 confirmed: A logo / brand identity is requested
- **False negatives:** confirmed: HR onboarding SaaS; confirmed: Laravel
- **Unsupported confirmed:** rule-1: A logo / brand identity is requested
- **Missing fields, extra:** content_owner; other; responsibilities; acceptance_criteria; design_direction; platform
- **Missing fields, not found:** feature_details; compliance
- **Contradictions missed:** Must be fully white-label so each customer uses their own branding and domain <> Our logo and brand must appear on every page
- **Questions not linked to a gold uncertainty:** How many distinct initial logo concepts would you like to review (e.g., 2 or 3)?; Will you provide all text, photos, and branding assets, or should we create them?; What exact deliverable marks the project 100% complete (e.g., live on your domain or source files handed over)?; Are 2 structured rounds of revisions included before final sign-off?; Who will be the single point of contact for final approvals?; Which final file formats do you need (vector SVG/AI/PDF, transparent PNG, social avatars)?; Are there specific colours you love or want to avoid?; Where will the logo appear most (website, product packaging, shop signage, social media)?; What is the exact spelling, capitalization, and optional tagline for the logo?
