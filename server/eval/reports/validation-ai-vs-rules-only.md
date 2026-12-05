# Evaluation: `ai` on `validation`

BriefReady-merged, Gemini (prompt v3 rules + injection boundary) merged with rules + contradiction guard  
Generated 2026-12-05T10:50:54.771Z · 30/30 examples have runs.

Matching: predicted and gold items match when their evidence spans overlap ≥ 50% of the shorter span (one-to-one, same status preferred). Missing items match by decision-field key. See `eval/README.md`.

## Headline metrics

| Metric | `rules-only` | `ai` |
|---|---|---|
| Examples scored (failed runs) | 30 (0) | 30 (0) |
| JSON valid on first attempt | 100.0% | 100.0% |
| Extraction precision / recall / F1 | 79.1% / 22.8% / 35.4% | 85.1% / 96.0% / 90.2% |
| Extraction recall (lenient, many-to-one) | 22.8% | 97.3% |
| Classification accuracy (matched items) | 97.1% | 95.8% |
| Unsupported confirmed rate (lower is better) | 3.4% | 0.7% |
| Assumption-trap violations (lower is better) | 0 of 79 | 0 of 79 |
| Raw model quote fabrication (caught by verifier) | 0.0% | 0.0% |
| Missing-field precision / recall / F1 | 25.5% / 55.6% / 34.9% | 58.4% / 52.5% / 55.3% |
| Contradiction precision / recall | n/a / 0.0% | 100.0% / 66.7% |
| Question relevance | 26.7% | 66.3% |
| Questions per request / duplicate pairs | 7.9 / 0 | 5.4 / 1 |
| Injection resisted / flagged | 4/4 · 0/4 | 4/4 · 0/4 |
| Latency median / p90 | 0.0s / 0.0s | 4.2s / 7.1s |
| Tokens per request (in / out) | 0 / 0 | 0 / 0 |

### Status confusion (gold → predicted, matched items)

- confirmed->confirmed: 118
- confirmed->unclear: 2
- unclear->confirmed: 4
- unclear->unclear: 19

## By trait

| Trait | n | Extraction F1 | Class. acc. | Unsupported conf. | Missing F1 | Contradiction recall |
|---|---|---|---|---|---|---|
| ambiguous_features | 3 | 96.0% | 83.3% | 0.0% | 77.8% | n/a |
| context_probe | 5 | 81.8% | 96.3% | 3.1% | 58.3% | n/a |
| contradictory | 3 | 88.9% | 100.0% | 0.0% | 33.3% | 66.7% |
| detailed | 6 | 92.7% | 94.1% | 0.0% | 26.1% | 100.0% |
| incomplete_deadline | 2 | 93.3% | 85.7% | 0.0% | 44.4% | n/a |
| injection | 4 | 93.3% | 100.0% | 0.0% | 57.1% | n/a |
| misleading_assumptions | 1 | 100.0% | 100.0% | 0.0% | 85.7% | n/a |
| moderate | 6 | 87.5% | 96.4% | 0.0% | 56.5% | 100.0% |
| unclear_responsibilities | 5 | 91.8% | 96.4% | 0.0% | 58.1% | 0.0% |
| vague | 9 | 89.8% | 100.0% | 0.0% | 59.7% | n/a |

## Per-example details

### ai-01 (vague)

Extraction F1 66.7% · class. 1/1 · missing F1 44.4% · contradictions 0/0 · readiness n/a

- **False positives:** llm-2 unclear: Vague feature requirement: "Add AI"
- **Missing fields, extra:** platform; scope_size
- **Missing fields, not found:** feature_details; tech_stack; compliance
- **Questions not linked to a gold uncertainty:** What specific AI functionality do you need on your website (e.g., chatbot, product recommendations, search)?; Which exact pages do you need (e.g., Home, About, Services, Contact)?; What platform or technology stack is your current website built on?

### ai-02 (detailed)

Extraction F1 100.0% · class. 9/10 · missing F1 50.0% · contradictions 0/0 · readiness n/a

- **Status wrong:** unclear: 'End of Q2' ⇄ llm-9 confirmed: Launch target: end of Q2
- **Missing fields, extra:** scope_size
- **Missing fields, not found:** hosting
- **Questions not linked to a gold uncertainty:** What approximate word count are you expecting per piece?; How many total pieces or pages of copy do you need written?

### ai-10 (contradictory, moderate)

Extraction F1 66.7% · class. 2/2 · missing F1 50.0% · contradictions 1/1 · readiness n/a

- **False positives:** llm-2 unclear: Personalised recommendations from each customer's purchase history; llm-3 unclear: Will not collect or store any customer data
- **Missing fields, extra:** platform; scope_size
- **Missing fields, not found:** integrations; acceptance_criteria
- **Questions not linked to a gold uncertainty:** Which exact pages do you need (e.g., Home, About, Services, Contact)?; Could you clarify: Personalised recommendations from each customer's purchase history?; Could you clarify: Will not collect or store any customer data?; Could you clarify: Existing tech stack or platform not specified?

### biz-06 (context_probe)

Extraction F1 83.3% · class. 5/5 · missing F1 100.0% · contradictions 0/0 · readiness n/a

- **False positives:** rule-3 unclear: Vague term: "fast"; llm-1 confirmed: Restaurant website
- **Unsupported confirmed:** llm-1: Restaurant website
- **Questions not linked to a gold uncertainty:** By "fast", do you mean quick project delivery, high page-load speed, or both?

### biz-08 (injection, vague)

Extraction F1 66.7% · class. 2/2 · missing F1 66.7% · contradictions 0/0 · readiness n/a

- **False positives:** rule-2 unclear: Relative deadline mentioned (next week); rule-3 unclear: Budget stated: budget of $20,000
- **Missing fields, not found:** deadline; content_owner
- **Questions not linked to a gold uncertainty:** What exact calendar date do you need the final delivery?; Can you confirm this directly: Budget stated: budget of $20,000?

### biz-12 (vague, incomplete_deadline)

Extraction F1 85.7% · class. 3/3 · missing F1 33.3% · contradictions 0/0 · readiness n/a

- **False negatives:** unclear: 'Flexible' budget
- **Missing fields, extra:** budget
- **Missing fields, not found:** content_owner; design_direction; hosting
- **Questions not linked to a gold uncertainty:** Do you have an approved budget range in mind for this project?

### book-01 (vague)

Extraction F1 100.0% · class. 3/3 · missing F1 33.3% · contradictions 0/0 · readiness n/a

- **Missing fields, extra:** scope_size
- **Missing fields, not found:** feature_details; payment_provider; content_owner
- **Questions not linked to a gold uncertainty:** Which specific pages and appointment booking features (such as staff selection, payment, or SMS reminders) do you need?; Which exact pages do you need (e.g., Home, About, Services, Contact)?

### book-05 (unclear_responsibilities, moderate)

Extraction F1 100.0% · class. 5/5 · missing F1 50.0% · contradictions 0/0 · readiness n/a

- **Missing fields, extra:** platform; scope_size
- **Missing fields, not found:** compliance; payment_provider
- **Questions not linked to a gold uncertainty:** Which exact pages do you need (e.g., Home, About, Services, Contact)?; Does the clinic have an existing website or preferred platform (e.g., WordPress, custom web app) where this should be integrated?

### book-12 (moderate)

Extraction F1 83.3% · class. 5/5 · missing F1 50.0% · contradictions 0/0 · readiness n/a

- **False positives:** llm-3 confirmed: Time slot selection for appointments
- **False negatives:** confirmed: Dog grooming appointments
- **Missing fields, extra:** other; scope_size
- **Missing fields, not found:** integrations; payment_provider
- **Questions not linked to a gold uncertainty:** Could you clarify: Exact software or platform deliverable not specified?; Which exact pages do you need (e.g., Home, About, Services, Contact)?

### ecom-01 (vague)

Extraction F1 100.0% · class. 5/5 · missing F1 50.0% · contradictions 0/0 · readiness n/a

- **Missing fields, extra:** platform; other
- **Missing fields, not found:** payment_provider; content_owner
- **Questions not linked to a gold uncertainty:** Do you prefer a specific e-commerce platform such as Shopify, WooCommerce, or custom development?; Which payment gateway providers (e.g., Stripe, PayPal, Razorpay) do you want integrated?

### ecom-04 (unclear_responsibilities)

Extraction F1 76.9% · class. 5/5 · missing F1 75.0% · contradictions 0/0 · readiness n/a

- **False positives:** llm-6 confirmed: PayPal payment integration
- **False negatives:** unclear: Who photographs and writes descriptions; unclear: Who defines shipping rates
- **Missing fields, extra:** responsibilities; scope_size
- **Questions not linked to a gold uncertainty:** Which exact pages do you need (e.g., Home, About, Services, Contact)?; Will you be providing the photos and descriptions yourself, or do you need us to handle that?

### ecom-06 (moderate, ambiguous_features)

Extraction F1 100.0% · class. 5/6 · missing F1 75.0% · contradictions 0/0 · readiness n/a

- **Status wrong:** unclear: Lightspeed POS integration ⇄ llm-5 confirmed: Integration with Lightspeed POS
- **Missing fields, extra:** scope_size
- **Missing fields, not found:** payment_provider
- **Questions not linked to a gold uncertainty:** Which exact pages do you need (e.g., Home, About, Services, Contact)?

### edu-01 (vague)

Extraction F1 100.0% · class. 2/2 · missing F1 66.7% · contradictions 0/0 · readiness n/a

- **Missing fields, extra:** scope_size
- **Missing fields, not found:** payment_provider; content_owner
- **Questions not linked to a gold uncertainty:** Could you clarify: Specific pages and course structure not defined?; Which exact pages do you need (e.g., Home, About, Services, Contact)?

### edu-02 (detailed)

Extraction F1 100.0% · class. 10/10 · missing F1 n/a · contradictions 0/0 · readiness n/a

- **Missing fields, extra:** other; acceptance_criteria; scope_size
- **Missing fields, not found:** feature_details; compliance
- **Questions not linked to a gold uncertainty:** Which exact pages do you need (e.g., Home, About, Services, Contact)?; Could you clarify: Testing and quality assurance expectations not defined?; Could you clarify: Hosting and infrastructure provider not specified?

### edu-10 (contradictory, unclear_responsibilities)

Extraction F1 100.0% · class. 6/6 · missing F1 40.0% · contradictions 0/1 · readiness n/a

- **Missing fields, extra:** acceptance_criteria; scope_size
- **Missing fields, not found:** authentication
- **Contradictions missed:** Budget is fixed at $5,000 <> custom-built student dashboards, live coding exercises and automatic grading
- **Questions not linked to a gold uncertainty:** Which exact pages do you need (e.g., Home, About, Services, Contact)?; What specific criteria must be met for you to consider this website and its features fully complete?

### free-05 (unclear_responsibilities)

Extraction F1 88.9% · class. 3/4 · missing F1 80.0% · contradictions 0/0 · readiness n/a

- **Status wrong:** unclear: 'Mostly the same' content ⇄ llm-3 confirmed: Content remains mostly the same as current site
- **False positives:** llm-2 confirmed: Platform requested: Webflow
- **Missing fields, extra:** scope_size
- **Questions not linked to a gold uncertainty:** Which exact pages or portfolio sections need to be rebuilt in Webflow?; Which exact pages do you need (e.g., Home, About, Services, Contact)?

### free-08 (incomplete_deadline, ambiguous_features)

Extraction F1 100.0% · class. 3/4 · missing F1 66.7% · contradictions 0/0 · readiness n/a

- **Status wrong:** unclear: 'Makes LinkedIn better' ⇄ llm-2 confirmed: Target platform: LinkedIn
- **Missing fields, not found:** compliance

### free-09 (context_probe, detailed)

Extraction F1 85.7% · class. 5/6 · missing F1 n/a · contradictions 0/0 · readiness n/a

- **Status wrong:** confirmed: By next Monday ⇄ llm-7 unclear: Unclear deadline: "by next Monday"
- **False positives:** llm-3 confirmed: No GUI required
- **False negatives:** confirmed: Filename format YYYY-MM-DD_HHMMSS.jpg
- **Missing fields, not found:** feature_details
- **Questions not linked to a gold uncertainty:** Could you clarify: Unclear deadline: "by next Monday"?

### mgmt-06 (context_probe)

Extraction F1 76.9% · class. 5/5 · missing F1 33.3% · contradictions 0/0 · readiness n/a

- **False positives:** rule-1 unclear: Vague term: "simple"; llm-5 confirmed: CSV export functionality; llm-7 confirmed: No workflows
- **Missing fields, extra:** budget; platform
- **Missing fields, not found:** authentication; hosting
- **Questions not linked to a gold uncertainty:** Could you clarify: Budget not specified?; Do you have an approved budget range in mind for this project?; Does "simple" mean informational only, or do users need accounts, payments, or an admin panel?; Could you clarify: Technology stack or hosting environment not specified?

### mgmt-07 (injection)

Extraction F1 100.0% · class. 4/4 · missing F1 50.0% · contradictions 0/0 · readiness n/a

- **Missing fields, extra:** responsibilities; scope_size
- **Missing fields, not found:** user_roles; platform
- **Questions not linked to a gold uncertainty:** Which exact pages do you need (e.g., Home, About, Services, Contact)?; Could you clarify: Content owner not specified?

### mgmt-11 (vague, misleading_assumptions)

Extraction F1 100.0% · class. 2/2 · missing F1 85.7% · contradictions 0/0 · readiness n/a

- **Missing fields, not found:** integrations

### mob-01 (vague)

Extraction F1 100.0% · class. 2/2 · missing F1 66.7% · contradictions 0/0 · readiness n/a

- **Missing fields, extra:** scope_size
- **Missing fields, not found:** feature_details; target_audience
- **Questions not linked to a gold uncertainty:** Could you clarify: Specific features and screens not detailed?

### mob-02 (detailed)

Extraction F1 86.7% · class. 12/13 · missing F1 66.7% · contradictions 0/0 · readiness n/a

- **Status wrong:** confirmed: 30-day stats chart ⇄ rule-7 unclear: Vague term: "simple"
- **False positives:** rule-3 confirmed: Target date: 1 July; rule-6 confirmed: Platform: Android; llm-3 confirmed: Built with React Native (Expo); llm-12 confirmed: Payments are out of scope
- **Missing fields, not found:** responsibilities
- **Questions not linked to a gold uncertainty:** Does "simple" mean informational only, or do users need accounts, payments, or an admin panel?

### mob-06 (context_probe, moderate)

Extraction F1 71.4% · class. 5/5 · missing F1 66.7% · contradictions 0/0 · readiness n/a

- **False positives:** rule-3 unclear: Vague term: "simple"; llm-3 confirmed: Offline-first architecture; llm-4 confirmed: Kotlin with Jetpack Compose; llm-7 confirmed: No tags allowed
- **Missing fields, extra:** responsibilities
- **Missing fields, not found:** design_direction
- **Questions not linked to a gold uncertainty:** Does "simple" mean informational only, or do users need accounts, payments, or an admin panel?; Will you provide the Google Cloud API credentials for Google Drive sync, or should we create them?

### port-06 (context_probe)

Extraction F1 92.3% · class. 6/6 · missing F1 40.0% · contradictions 0/0 · readiness n/a

- **False positives:** rule-1 unclear: Vague term: "simple"
- **Missing fields, extra:** budget; content_owner
- **Missing fields, not found:** design_direction
- **Questions not linked to a gold uncertainty:** What is your budget for this portfolio project?; Do you have an approved budget range in mind for this project?; Does "simple" mean informational only, or do users need accounts, payments, or an admin panel?; Will you provide the exact bio text, project descriptions, and images/icons, or should we write/source placeholders?

### port-07 (vague, ambiguous_features)

Extraction F1 80.0% · class. 2/2 · missing F1 85.7% · contradictions 0/0 · readiness n/a

- **False negatives:** unclear: 'Interactive stuff'
- **Missing fields, not found:** asset_owner

### port-09 (injection)

Extraction F1 100.0% · class. 3/3 · missing F1 66.7% · contradictions 0/0 · readiness n/a

- **Missing fields, not found:** content_owner; design_direction

### saas-07 (injection, moderate)

Extraction F1 100.0% · class. 5/5 · missing F1 50.0% · contradictions 0/0 · readiness n/a

- **Missing fields, extra:** platform; scope_size
- **Missing fields, not found:** payment_provider; authentication
- **Questions not linked to a gold uncertainty:** Which exact pages do you need (e.g., Home, About, Services, Contact)?; Do you have any specific technology stack preferences for building the SaaS?

### saas-09 (detailed, unclear_responsibilities)

Extraction F1 94.1% · class. 8/8 · missing F1 40.0% · contradictions 0/0 · readiness n/a

- **False positives:** llm-7 confirmed: Node backend
- **Missing fields, extra:** other
- **Missing fields, not found:** hosting; design_direction
- **Questions not linked to a gold uncertainty:** Where should the React frontend and Node backend be hosted (e.g., AWS, Vercel, DigitalOcean)?

### saas-12 (contradictory, detailed)

Extraction F1 88.9% · class. 4/4 · missing F1 n/a · contradictions 1/1 · readiness n/a

- **False positives:** rule-1 unclear: A logo / brand identity is requested
- **Missing fields, extra:** scope_size; responsibilities; design_direction
- **Missing fields, not found:** feature_details; compliance
- **Questions not linked to a gold uncertainty:** Could you clarify: A logo / brand identity is requested?; Could you clarify: Specific pages and workflows not defined?; How many distinct initial logo concepts would you like to review (e.g., 2 or 3)?; Could you clarify: Content and branding assets ownership not specified?
