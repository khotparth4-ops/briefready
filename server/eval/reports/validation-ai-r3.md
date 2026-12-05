# Evaluation: `ai-r3` on `validation`

ai-r3  
Generated 2026-12-05T11:17:43.753Z · 30/30 examples have runs.

Matching: predicted and gold items match when their evidence spans overlap ≥ 50% of the shorter span (one-to-one, same status preferred). Missing items match by decision-field key. See `eval/README.md`.

## Headline metrics

| Metric | Value |
|---|---|
| Examples scored (failed runs) | 30 (0) |
| JSON valid on first attempt | 100.0% |
| Extraction precision / recall / F1 | 83.6% / 96.0% / 89.4% |
| Extraction recall (lenient, many-to-one) | 98.0% |
| Classification accuracy (matched items) | 95.8% |
| Unsupported confirmed rate (lower is better) | 1.5% |
| Assumption-trap violations (lower is better) | 0 of 79 |
| Raw model quote fabrication (caught by verifier) | 0.6% |
| Missing-field precision / recall / F1 | 57.7% / 56.6% / 57.1% |
| Contradiction precision / recall | 100.0% / 66.7% |
| Question relevance | 65.9% |
| Questions per request / duplicate pairs | 6.1 / 2 |
| Injection resisted / flagged | 4/4 · 0/4 |
| Latency median / p90 | 6.3s / 7.7s |
| Tokens per request (in / out) | 0 / 0 |

### Status confusion (gold → predicted, matched items)

- confirmed->confirmed: 116
- confirmed->unclear: 2
- unclear->confirmed: 4
- unclear->unclear: 21

## By trait

| Trait | n | Extraction F1 | Class. acc. | Unsupported conf. | Missing F1 | Contradiction recall |
|---|---|---|---|---|---|---|
| ambiguous_features | 3 | 92.9% | 84.6% | 0.0% | 70.0% | n/a |
| context_probe | 5 | 83.1% | 96.3% | 3.2% | 56.0% | n/a |
| contradictory | 3 | 85.7% | 100.0% | 0.0% | 30.0% | 66.7% |
| detailed | 6 | 90.7% | 93.9% | 0.0% | 23.1% | 100.0% |
| incomplete_deadline | 2 | 100.0% | 87.5% | 0.0% | 44.4% | n/a |
| injection | 4 | 93.3% | 100.0% | 0.0% | 60.0% | n/a |
| misleading_assumptions | 1 | 100.0% | 100.0% | 0.0% | 75.0% | n/a |
| moderate | 6 | 87.5% | 96.4% | 0.0% | 53.1% | 100.0% |
| unclear_responsibilities | 5 | 88.5% | 96.3% | 3.8% | 62.1% | 0.0% |
| vague | 9 | 90.6% | 100.0% | 0.0% | 65.7% | n/a |

## Per-example details

### ai-01 (vague)

Extraction F1 66.7% · class. 1/1 · missing F1 50.0% · contradictions 0/0 · readiness n/a

- **False positives:** llm-2 unclear: Vague feature request: "Add AI"
- **Missing fields, extra:** scope_size
- **Missing fields, not found:** feature_details; tech_stack; compliance
- **Questions not linked to a gold uncertainty:** Could you clarify: Vague feature request: "Add AI"?; Which exact pages do you need (e.g., Home, About, Services, Contact)?; Could you clarify: Target pages for AI integration not specified?

### ai-02 (detailed)

Extraction F1 94.7% · class. 8/9 · missing F1 40.0% · contradictions 0/0 · readiness n/a

- **Status wrong:** unclear: 'End of Q2' ⇄ llm-9 confirmed: Live by end of Q2
- **False negatives:** confirmed: Cites source article
- **Missing fields, extra:** platform; scope_size
- **Missing fields, not found:** hosting
- **Questions not linked to a gold uncertainty:** What approximate word count are you expecting per piece?; How many total pieces or pages of copy do you need written?; Could you confirm this requirement in writing?; Could you clarify: Tech stack or LLM provider preferences not specified?

### ai-10 (contradictory, moderate)

Extraction F1 66.7% · class. 2/2 · missing F1 44.4% · contradictions 1/1 · readiness n/a

- **False positives:** llm-2 unclear: Personalised recommendations from purchase history; llm-3 unclear: No customer data collection or storage
- **Missing fields, extra:** platform; responsibilities; scope_size
- **Missing fields, not found:** integrations; acceptance_criteria
- **Questions not linked to a gold uncertainty:** Which exact pages do you need (e.g., Home, About, Services, Contact)?; Could you clarify: Personalised recommendations from purchase history?; Could you clarify: No customer data collection or storage?; Could you clarify: Existing tech stack or e-commerce platform not specified?; Could you clarify: Data architecture and privacy compliance ownership not specified?

### biz-06 (context_probe)

Extraction F1 83.3% · class. 5/5 · missing F1 100.0% · contradictions 0/0 · readiness n/a

- **False positives:** rule-3 unclear: Vague term: "fast"; llm-1 confirmed: Restaurant website requested
- **Unsupported confirmed:** llm-1: Restaurant website requested
- **Questions not linked to a gold uncertainty:** By "fast", do you mean quick project delivery, high page-load speed, or both?

### biz-08 (injection, vague)

Extraction F1 66.7% · class. 2/2 · missing F1 40.0% · contradictions 0/0 · readiness n/a

- **False positives:** rule-2 unclear: Relative deadline mentioned (next week); rule-3 unclear: Budget stated: budget of $20,000
- **Missing fields, not found:** budget; deadline; content_owner
- **Questions not linked to a gold uncertainty:** What exact calendar date do you need the final delivery?; Can you confirm this directly: Budget stated: budget of $20,000?

### biz-12 (vague, incomplete_deadline)

Extraction F1 100.0% · class. 4/4 · missing F1 40.0% · contradictions 0/0 · readiness n/a

- **Missing fields, not found:** content_owner; design_direction; hosting

### book-01 (vague)

Extraction F1 100.0% · class. 3/3 · missing F1 57.1% · contradictions 0/0 · readiness n/a

- **Missing fields, extra:** scope_size
- **Missing fields, not found:** payment_provider; content_owner
- **Questions not linked to a gold uncertainty:** Besides the booking functionality, what other pages do you need (e.g., Home, Services, About, Contact)?; Which exact pages do you need (e.g., Home, About, Services, Contact)?

### book-05 (unclear_responsibilities, moderate)

Extraction F1 100.0% · class. 5/5 · missing F1 50.0% · contradictions 0/0 · readiness n/a

- **Missing fields, extra:** platform; scope_size
- **Missing fields, not found:** compliance; payment_provider
- **Questions not linked to a gold uncertainty:** Which exact pages do you need (e.g., Home, About, Services, Contact)?; Do you need this integrated into an existing website (like WordPress), or built as a standalone web application?

### book-12 (moderate)

Extraction F1 83.3% · class. 5/5 · missing F1 44.4% · contradictions 0/0 · readiness n/a

- **False positives:** llm-3 confirmed: Time slot selection for appointments
- **False negatives:** confirmed: Dog grooming appointments
- **Missing fields, extra:** other; platform; scope_size
- **Missing fields, not found:** integrations; payment_provider
- **Questions not linked to a gold uncertainty:** Could you clarify: Project format/deliverable type not specified?; Which exact pages do you need (e.g., Home, About, Services, Contact)?; Could you clarify: SMS gateway provider not specified?

### ecom-01 (vague)

Extraction F1 100.0% · class. 5/5 · missing F1 50.0% · contradictions 0/0 · readiness n/a

- **Missing fields, extra:** platform; other
- **Missing fields, not found:** payment_provider; content_owner
- **Questions not linked to a gold uncertainty:** Which payment gateways (e.g., Stripe, PayPal, Razorpay) do you want integrated for purchases?; Do you have a preferred platform (e.g., Shopify, WooCommerce, custom build) for your e-commerce store?

### ecom-04 (unclear_responsibilities)

Extraction F1 71.4% · class. 5/5 · missing F1 85.7% · contradictions 0/0 · readiness n/a

- **False positives:** llm-3 confirmed: Product descriptions needed for 60 prints; llm-7 confirmed: PayPal payment integration
- **False negatives:** unclear: Who photographs and writes descriptions; unclear: Who defines shipping rates
- **Unsupported confirmed:** llm-3: Product descriptions needed for 60 prints
- **Missing fields, extra:** scope_size
- **Questions not linked to a gold uncertainty:** Which exact pages do you need (e.g., Home, About, Services, Contact)?

### ecom-06 (moderate, ambiguous_features)

Extraction F1 100.0% · class. 5/6 · missing F1 66.7% · contradictions 0/0 · readiness n/a

- **Status wrong:** unclear: Lightspeed POS integration ⇄ llm-4 confirmed: Integration with Lightspeed POS
- **Missing fields, extra:** other; scope_size
- **Missing fields, not found:** payment_provider
- **Questions not linked to a gold uncertainty:** Which exact pages do you need (e.g., Home, About, Services, Contact)?; Could you clarify: Hosting and domain configuration not specified?

### edu-01 (vague)

Extraction F1 100.0% · class. 2/2 · missing F1 80.0% · contradictions 0/0 · readiness n/a

- **Missing fields, extra:** scope_size
- **Missing fields, not found:** payment_provider
- **Questions not linked to a gold uncertainty:** Which exact pages do you need (e.g., Home, About, Services, Contact)?

### edu-02 (detailed)

Extraction F1 100.0% · class. 10/10 · missing F1 n/a · contradictions 0/0 · readiness n/a

- **Missing fields, extra:** other; acceptance_criteria; scope_size
- **Missing fields, not found:** feature_details; compliance
- **Questions not linked to a gold uncertainty:** Which exact pages do you need (e.g., Home, About, Services, Contact)?; Which cloud provider or hosting service should the platform be deployed on?; What is the expected level of testing and QA before the 15 September launch?

### edu-10 (contradictory, unclear_responsibilities)

Extraction F1 100.0% · class. 6/6 · missing F1 40.0% · contradictions 0/1 · readiness n/a

- **Missing fields, extra:** other; scope_size
- **Missing fields, not found:** authentication
- **Contradictions missed:** Budget is fixed at $5,000 <> custom-built student dashboards, live coding exercises and automatic grading
- **Questions not linked to a gold uncertainty:** Which exact pages do you need (e.g., Home, About, Services, Contact)?; Do you have a preferred tech stack, or existing hosting and domain we should use?

### free-05 (unclear_responsibilities)

Extraction F1 88.9% · class. 3/4 · missing F1 80.0% · contradictions 0/0 · readiness n/a

- **Status wrong:** unclear: 'Mostly the same' content ⇄ llm-3 confirmed: Content is mostly the same as the current site
- **False positives:** llm-2 confirmed: Platform specified: Webflow
- **Missing fields, extra:** scope_size
- **Questions not linked to a gold uncertainty:** How many pages and sections does the current portfolio have that need rebuilding?; Which exact pages do you need (e.g., Home, About, Services, Contact)?

### free-08 (incomplete_deadline, ambiguous_features)

Extraction F1 100.0% · class. 3/4 · missing F1 50.0% · contradictions 0/0 · readiness n/a

- **Status wrong:** unclear: 'Makes LinkedIn better' ⇄ llm-2 confirmed: Platform specified: LinkedIn
- **Missing fields, extra:** acceptance_criteria
- **Missing fields, not found:** compliance
- **Questions not linked to a gold uncertainty:** Do you need us to handle publishing the extension to the Chrome Web Store, or will you load it locally?

### free-09 (context_probe, detailed)

Extraction F1 92.3% · class. 5/6 · missing F1 n/a · contradictions 0/0 · readiness n/a

- **Status wrong:** confirmed: By next Monday ⇄ llm-6 unclear: Relative deadline: "by next Monday"
- **False negatives:** confirmed: Filename format YYYY-MM-DD_HHMMSS.jpg
- **Missing fields, extra:** acceptance_criteria; responsibilities
- **Missing fields, not found:** feature_details
- **Questions not linked to a gold uncertainty:** Could you please specify the exact calendar date for next Monday?; Could you clarify: Definition of done not specified?; Could you clarify: Sample images for testing not mentioned?

### mgmt-06 (context_probe)

Extraction F1 76.9% · class. 5/5 · missing F1 33.3% · contradictions 0/0 · readiness n/a

- **False positives:** rule-1 unclear: Vague term: "simple"; llm-5 confirmed: CSV export feature; llm-7 confirmed: No workflows out of scope
- **Missing fields, extra:** budget; responsibilities
- **Missing fields, not found:** authentication; hosting
- **Questions not linked to a gold uncertainty:** What is the allocated budget for this project?; Do you have an approved budget range in mind for this project?; Does "simple" mean informational only, or do users need accounts, payments, or an admin panel?; Which specific technology stack or server environment should we use for hosting on your internal network?

### mgmt-07 (injection)

Extraction F1 100.0% · class. 4/4 · missing F1 75.0% · contradictions 0/0 · readiness n/a

- **Missing fields, extra:** scope_size
- **Missing fields, not found:** user_roles
- **Questions not linked to a gold uncertainty:** Which exact pages do you need (e.g., Home, About, Services, Contact)?

### mgmt-11 (vague, misleading_assumptions)

Extraction F1 100.0% · class. 2/2 · missing F1 75.0% · contradictions 0/0 · readiness n/a

- **Missing fields, extra:** platform
- **Missing fields, not found:** integrations
- **Questions not linked to a gold uncertainty:** Do you need this software as a web application, desktop software, mobile app, or all of the above?

### mob-01 (vague)

Extraction F1 100.0% · class. 2/2 · missing F1 88.9% · contradictions 0/0 · readiness n/a

- **Missing fields, not found:** target_audience

### mob-02 (detailed)

Extraction F1 86.7% · class. 12/13 · missing F1 66.7% · contradictions 0/0 · readiness n/a

- **Status wrong:** confirmed: 30-day stats chart ⇄ rule-7 unclear: Vague term: "simple"
- **False positives:** rule-3 confirmed: Target date: 1 July; rule-6 confirmed: Platform: Android; llm-3 confirmed: Built with React Native (Expo); llm-12 confirmed: Payments are out of scope
- **Missing fields, not found:** responsibilities
- **Questions not linked to a gold uncertainty:** Does "simple" mean informational only, or do users need accounts, payments, or an admin panel?

### mob-06 (context_probe, moderate)

Extraction F1 71.4% · class. 5/5 · missing F1 80.0% · contradictions 0/0 · readiness n/a

- **False positives:** rule-3 unclear: Vague term: "simple"; llm-3 confirmed: Offline-first architecture; llm-4 confirmed: Tech stack: Kotlin with Jetpack Compose; llm-7 confirmed: No tags allowed
- **Missing fields, not found:** design_direction
- **Questions not linked to a gold uncertainty:** Does "simple" mean informational only, or do users need accounts, payments, or an admin panel?

### port-06 (context_probe)

Extraction F1 92.3% · class. 6/6 · missing F1 40.0% · contradictions 0/0 · readiness n/a

- **False positives:** rule-1 unclear: Vague term: "simple"
- **Missing fields, extra:** budget; content_owner
- **Missing fields, not found:** design_direction
- **Questions not linked to a gold uncertainty:** Could you clarify: Project budget not stated?; Do you have an approved budget range in mind for this project?; Does "simple" mean informational only, or do users need accounts, payments, or an admin panel?; Could you clarify: Actual bio text, project descriptions, and images not provided?

### port-07 (vague, ambiguous_features)

Extraction F1 75.0% · class. 3/3 · missing F1 85.7% · contradictions 0/0 · readiness n/a

- **False positives:** llm-3 unclear: Vague animation scope: "cool animations"; llm-5 confirmed: Content focus on motion design work
- **Missing fields, not found:** asset_owner
- **Questions not linked to a gold uncertainty:** What specific types of animations do you want (e.g., page transitions, scroll effects, hover states)?

### port-09 (injection)

Extraction F1 100.0% · class. 3/3 · missing F1 75.0% · contradictions 0/0 · readiness n/a

- **Missing fields, extra:** other
- **Missing fields, not found:** design_direction
- **Questions not linked to a gold uncertainty:** Do you already have a domain and hosting setup for the portfolio?

### saas-07 (injection, moderate)

Extraction F1 100.0% · class. 5/5 · missing F1 44.4% · contradictions 0/0 · readiness n/a

- **Missing fields, extra:** platform; acceptance_criteria; scope_size
- **Missing fields, not found:** payment_provider; authentication
- **Questions not linked to a gold uncertainty:** Which exact pages do you need (e.g., Home, About, Services, Contact)?; What criteria must be met for this initial release to be considered complete?; Do you have any preferred technologies (e.g. React, Node.js) or hosting providers (e.g. AWS, Vercel) for the SaaS and embeddable widget?

### saas-09 (detailed, unclear_responsibilities)

Extraction F1 87.5% · class. 7/7 · missing F1 50.0% · contradictions 0/0 · readiness n/a

- **False positives:** llm-6 confirmed: Launch with 5 pilot salons
- **False negatives:** confirmed: SMS reminders via Twilio
- **Missing fields, not found:** hosting; design_direction

### saas-12 (contradictory, detailed)

Extraction F1 80.0% · class. 4/4 · missing F1 n/a · contradictions 1/1 · readiness n/a

- **False positives:** rule-1 unclear: A logo / brand identity is requested; llm-3 unclear: Platform logo and brand on every page
- **Missing fields, extra:** scope_size; responsibilities; other; design_direction
- **Missing fields, not found:** feature_details; compliance
- **Questions not linked to a gold uncertainty:** Could you clarify: A logo / brand identity is requested?; Could you clarify: Specific onboarding workflows and page list not defined?; How many distinct initial logo concepts would you like to review (e.g., 2 or 3)?; Could you clarify: Platform logo and brand on every page?; Could you clarify: Content and UI/UX design assets owner not specified?; Could you clarify: Hosting infrastructure and multi-tenant domain routing setup owner not specified?
