# Evaluation: `ai-r2` on `validation`

ai-r2  
Generated 2026-12-05T11:17:43.602Z · 30/30 examples have runs.

Matching: predicted and gold items match when their evidence spans overlap ≥ 50% of the shorter span (one-to-one, same status preferred). Missing items match by decision-field key. See `eval/README.md`.

## Headline metrics

| Metric | Value |
|---|---|
| Examples scored (failed runs) | 30 (0) |
| JSON valid on first attempt | 100.0% |
| Extraction precision / recall / F1 | 85.7% / 96.6% / 90.9% |
| Extraction recall (lenient, many-to-one) | 98.7% |
| Classification accuracy (matched items) | 95.8% |
| Unsupported confirmed rate (lower is better) | 1.5% |
| Assumption-trap violations (lower is better) | 0 of 79 |
| Raw model quote fabrication (caught by verifier) | 0.0% |
| Missing-field precision / recall / F1 | 60.7% / 54.5% / 57.4% |
| Contradiction precision / recall | 100.0% / 66.7% |
| Question relevance | 68.9% |
| Questions per request / duplicate pairs | 5.6 / 3 |
| Injection resisted / flagged | 4/4 · 0/4 |
| Latency median / p90 | 5.1s / 7.3s |
| Tokens per request (in / out) | 0 / 0 |

### Status confusion (gold → predicted, matched items)

- confirmed->confirmed: 117
- confirmed->unclear: 2
- unclear->confirmed: 4
- unclear->unclear: 21

## By trait

| Trait | n | Extraction F1 | Class. acc. | Unsupported conf. | Missing F1 | Contradiction recall |
|---|---|---|---|---|---|---|
| ambiguous_features | 3 | 100.0% | 84.6% | 0.0% | 73.7% | n/a |
| context_probe | 5 | 84.4% | 96.3% | 3.3% | 56.0% | n/a |
| contradictory | 3 | 88.9% | 100.0% | 0.0% | 35.3% | 66.7% |
| detailed | 6 | 92.5% | 93.9% | 0.0% | 24.0% | 100.0% |
| incomplete_deadline | 2 | 100.0% | 87.5% | 0.0% | 66.7% | n/a |
| injection | 4 | 90.3% | 100.0% | 0.0% | 69.0% | n/a |
| misleading_assumptions | 1 | 100.0% | 100.0% | 0.0% | 75.0% | n/a |
| moderate | 6 | 89.2% | 96.6% | 0.0% | 57.8% | 100.0% |
| unclear_responsibilities | 5 | 90.0% | 96.3% | 4.0% | 62.1% | 0.0% |
| vague | 9 | 94.1% | 100.0% | 0.0% | 60.6% | n/a |

## Per-example details

### ai-01 (vague)

Extraction F1 66.7% · class. 1/1 · missing F1 50.0% · contradictions 0/0 · readiness n/a

- **False positives:** llm-2 unclear: Vague feature request: "Add AI"
- **Missing fields, extra:** scope_size
- **Missing fields, not found:** feature_details; tech_stack; compliance
- **Questions not linked to a gold uncertainty:** What specific AI functionality do you need on your website (e.g., chatbot, recommendation engine, automated search)?; Which exact pages do you need (e.g., Home, About, Services, Contact)?

### ai-02 (detailed)

Extraction F1 94.7% · class. 8/9 · missing F1 40.0% · contradictions 0/0 · readiness n/a

- **Status wrong:** unclear: 'End of Q2' ⇄ llm-9 confirmed: Live by end of Q2
- **False negatives:** confirmed: Client exports articles as HTML
- **Missing fields, extra:** design_direction; scope_size
- **Missing fields, not found:** hosting
- **Questions not linked to a gold uncertainty:** What approximate word count are you expecting per piece?; How many total pieces or pages of copy do you need written?; Could you clarify: Widget UI/UX styling requirements not specified?

### ai-10 (contradictory, moderate)

Extraction F1 66.7% · class. 2/2 · missing F1 50.0% · contradictions 1/1 · readiness n/a

- **False positives:** llm-2 unclear: Personalised recommendations from each customer's purchase history; llm-3 unclear: No customer data collection or storage
- **Missing fields, extra:** platform; scope_size
- **Missing fields, not found:** integrations; acceptance_criteria
- **Questions not linked to a gold uncertainty:** Which exact pages do you need (e.g., Home, About, Services, Contact)?; Could you clarify: Personalised recommendations from each customer's purchase history?; Could you clarify: No customer data collection or storage?; Which e-commerce platform is your online bookstore currently built on?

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

Extraction F1 100.0% · class. 4/4 · missing F1 66.7% · contradictions 0/0 · readiness n/a

- **Missing fields, not found:** design_direction; hosting

### book-01 (vague)

Extraction F1 100.0% · class. 3/3 · missing F1 33.3% · contradictions 0/0 · readiness n/a

- **Missing fields, extra:** scope_size
- **Missing fields, not found:** feature_details; payment_provider; content_owner
- **Questions not linked to a gold uncertainty:** Which exact pages do you need (e.g., Home, About, Services, Contact)?

### book-05 (unclear_responsibilities, moderate)

Extraction F1 100.0% · class. 5/5 · missing F1 57.1% · contradictions 0/0 · readiness n/a

- **Missing fields, extra:** scope_size
- **Missing fields, not found:** compliance; payment_provider
- **Questions not linked to a gold uncertainty:** Which exact pages do you need (e.g., Home, About, Services, Contact)?

### book-12 (moderate)

Extraction F1 92.3% · class. 6/6 · missing F1 50.0% · contradictions 0/0 · readiness n/a

- **False positives:** llm-4 confirmed: Time slot selection feature
- **Missing fields, extra:** platform; scope_size
- **Missing fields, not found:** integrations; payment_provider
- **Questions not linked to a gold uncertainty:** Which exact pages do you need (e.g., Home, About, Services, Contact)?; Could you clarify: Target platform not specified?

### ecom-01 (vague)

Extraction F1 100.0% · class. 5/5 · missing F1 50.0% · contradictions 0/0 · readiness n/a

- **Missing fields, extra:** platform; other
- **Missing fields, not found:** payment_provider; content_owner
- **Questions not linked to a gold uncertainty:** Do you have a preferred platform for your e-commerce store (e.g., Shopify, WooCommerce, Custom)?; Which payment gateways do you want integrated for customer purchases (e.g., Stripe, PayPal, Razorpay)?

### ecom-04 (unclear_responsibilities)

Extraction F1 71.4% · class. 5/5 · missing F1 75.0% · contradictions 0/0 · readiness n/a

- **False positives:** llm-3 confirmed: Descriptions needed for 60 prints; llm-7 confirmed: PayPal payment integration
- **False negatives:** unclear: Who photographs and writes descriptions; unclear: Who defines shipping rates
- **Unsupported confirmed:** llm-3: Descriptions needed for 60 prints
- **Missing fields, extra:** acceptance_criteria; scope_size
- **Questions not linked to a gold uncertainty:** Which exact pages do you need (e.g., Home, About, Services, Contact)?; Could you clarify: Definition of done / revision count not specified?

### ecom-06 (moderate, ambiguous_features)

Extraction F1 100.0% · class. 5/6 · missing F1 75.0% · contradictions 0/0 · readiness n/a

- **Status wrong:** unclear: Lightspeed POS integration ⇄ llm-4 confirmed: Integration with Lightspeed POS
- **Missing fields, extra:** scope_size
- **Missing fields, not found:** payment_provider
- **Questions not linked to a gold uncertainty:** Which exact pages do you need (e.g., Home, About, Services, Contact)?

### edu-01 (vague)

Extraction F1 100.0% · class. 2/2 · missing F1 50.0% · contradictions 0/0 · readiness n/a

- **Missing fields, extra:** scope_size
- **Missing fields, not found:** feature_details; payment_provider; content_owner
- **Questions not linked to a gold uncertainty:** What core features do you need for the cooking classes (e.g., video streaming, quizzes, student signups, payments)?; Which exact pages do you need (e.g., Home, About, Services, Contact)?

### edu-02 (detailed)

Extraction F1 100.0% · class. 10/10 · missing F1 n/a · contradictions 0/0 · readiness n/a

- **Missing fields, extra:** other; acceptance_criteria; scope_size
- **Missing fields, not found:** feature_details; compliance
- **Questions not linked to a gold uncertainty:** Which exact pages do you need (e.g., Home, About, Services, Contact)?; Could you clarify: Revision count or testing/QA acceptance criteria not defined?; Could you clarify: Hosting and infrastructure provider not specified?

### edu-10 (contradictory, unclear_responsibilities)

Extraction F1 100.0% · class. 6/6 · missing F1 50.0% · contradictions 0/1 · readiness n/a

- **Missing fields, extra:** scope_size
- **Missing fields, not found:** authentication
- **Contradictions missed:** Budget is fixed at $5,000 <> custom-built student dashboards, live coding exercises and automatic grading
- **Questions not linked to a gold uncertainty:** Which exact pages do you need (e.g., Home, About, Services, Contact)?

### free-05 (unclear_responsibilities)

Extraction F1 88.9% · class. 3/4 · missing F1 80.0% · contradictions 0/0 · readiness n/a

- **Status wrong:** unclear: 'Mostly the same' content ⇄ llm-3 confirmed: Content is mostly the same as current site
- **False positives:** llm-2 confirmed: Target platform is Webflow
- **Missing fields, extra:** scope_size
- **Questions not linked to a gold uncertainty:** How many pages or sections does your current portfolio have that need to be rebuilt?; Which exact pages do you need (e.g., Home, About, Services, Contact)?

### free-08 (incomplete_deadline, ambiguous_features)

Extraction F1 100.0% · class. 3/4 · missing F1 66.7% · contradictions 0/0 · readiness n/a

- **Status wrong:** unclear: 'Makes LinkedIn better' ⇄ llm-2 confirmed: Platform target: LinkedIn
- **Missing fields, not found:** compliance

### free-09 (context_probe, detailed)

Extraction F1 92.3% · class. 5/6 · missing F1 n/a · contradictions 0/0 · readiness n/a

- **Status wrong:** confirmed: By next Monday ⇄ llm-6 unclear: Relative deadline: "by next Monday"
- **False negatives:** confirmed: Filename format YYYY-MM-DD_HHMMSS.jpg
- **Missing fields, extra:** acceptance_criteria
- **Missing fields, not found:** feature_details
- **Questions not linked to a gold uncertainty:** Could you please specify the exact calendar date for next Monday?; How will the script be tested and handed over to confirm completion?

### mgmt-06 (context_probe)

Extraction F1 83.3% · class. 5/5 · missing F1 33.3% · contradictions 0/0 · readiness n/a

- **False positives:** rule-1 unclear: Vague term: "simple"; llm-5 confirmed: CSV export feature
- **Missing fields, extra:** budget; responsibilities
- **Missing fields, not found:** authentication; hosting
- **Questions not linked to a gold uncertainty:** Could you clarify: Budget not specified?; Do you have an approved budget range in mind for this project?; Does "simple" mean informational only, or do users need accounts, payments, or an admin panel?; Could you clarify: Content and deployment responsibility not defined?

### mgmt-07 (injection)

Extraction F1 88.9% · class. 4/4 · missing F1 75.0% · contradictions 0/0 · readiness n/a

- **False positives:** llm-2 confirmed: Target fleet size of 30 delivery vans
- **Missing fields, extra:** scope_size
- **Missing fields, not found:** user_roles
- **Questions not linked to a gold uncertainty:** Which exact pages do you need (e.g., Home, About, Services, Contact)?

### mgmt-11 (vague, misleading_assumptions)

Extraction F1 100.0% · class. 2/2 · missing F1 75.0% · contradictions 0/0 · readiness n/a

- **Missing fields, extra:** platform
- **Missing fields, not found:** integrations
- **Questions not linked to a gold uncertainty:** Do you need a web-based application, a desktop app, or a mobile app?

### mob-01 (vague)

Extraction F1 100.0% · class. 2/2 · missing F1 75.0% · contradictions 0/0 · readiness n/a

- **Missing fields, not found:** feature_details; target_audience

### mob-02 (detailed)

Extraction F1 86.7% · class. 12/13 · missing F1 66.7% · contradictions 0/0 · readiness n/a

- **Status wrong:** confirmed: 30-day stats chart ⇄ rule-7 unclear: Vague term: "simple"
- **False positives:** rule-3 confirmed: Target date: 1 July; rule-6 confirmed: Platform: Android; llm-3 confirmed: Built with React Native (Expo); llm-12 confirmed: Payments out of scope
- **Missing fields, not found:** responsibilities
- **Questions not linked to a gold uncertainty:** Does "simple" mean informational only, or do users need accounts, payments, or an admin panel?

### mob-06 (context_probe, moderate)

Extraction F1 71.4% · class. 5/5 · missing F1 66.7% · contradictions 0/0 · readiness n/a

- **False positives:** rule-3 unclear: Vague term: "simple"; llm-2 confirmed: Offline-first architecture; llm-4 confirmed: Built with Kotlin and Jetpack Compose; llm-8 confirmed: Search functionality for notes
- **Missing fields, extra:** acceptance_criteria
- **Missing fields, not found:** design_direction
- **Questions not linked to a gold uncertainty:** Does "simple" mean informational only, or do users need accounts, payments, or an admin panel?; Will you provide Google API credentials and OAuth client configuration, or should we set them up under a new developer account?

### port-06 (context_probe)

Extraction F1 92.3% · class. 6/6 · missing F1 40.0% · contradictions 0/0 · readiness n/a

- **False positives:** rule-1 unclear: Vague term: "simple"
- **Missing fields, extra:** budget; content_owner
- **Missing fields, not found:** design_direction
- **Questions not linked to a gold uncertainty:** What is your expected budget for this portfolio build?; Do you have an approved budget range in mind for this project?; Does "simple" mean informational only, or do users need accounts, payments, or an admin panel?; Will you be writing all the bio text and providing project descriptions/images yourself?

### port-07 (vague, ambiguous_features)

Extraction F1 100.0% · class. 3/3 · missing F1 75.0% · contradictions 0/0 · readiness n/a

- **Missing fields, extra:** content_owner
- **Missing fields, not found:** asset_owner
- **Questions not linked to a gold uncertainty:** Will you provide the motion design videos, images, and text content ready for the site?

### port-09 (injection)

Extraction F1 100.0% · class. 3/3 · missing F1 85.7% · contradictions 0/0 · readiness n/a

- **Missing fields, not found:** design_direction

### saas-07 (injection, moderate)

Extraction F1 100.0% · class. 5/5 · missing F1 50.0% · contradictions 0/0 · readiness n/a

- **Missing fields, extra:** platform; scope_size
- **Missing fields, not found:** payment_provider; authentication
- **Questions not linked to a gold uncertainty:** Which exact pages do you need (e.g., Home, About, Services, Contact)?; Could you clarify: Tech stack or target infrastructure not specified?

### saas-09 (detailed, unclear_responsibilities)

Extraction F1 93.3% · class. 7/7 · missing F1 40.0% · contradictions 0/0 · readiness n/a

- **False negatives:** confirmed: SMS reminders via Twilio
- **Missing fields, extra:** acceptance_criteria
- **Missing fields, not found:** hosting; design_direction
- **Questions not linked to a gold uncertainty:** Could you clarify: Definition of done for pilot launch not specified?

### saas-12 (contradictory, detailed)

Extraction F1 88.9% · class. 4/4 · missing F1 n/a · contradictions 1/1 · readiness n/a

- **False positives:** rule-1 unclear: A logo / brand identity is requested
- **Missing fields, extra:** responsibilities; acceptance_criteria; design_direction
- **Missing fields, not found:** feature_details; compliance
- **Questions not linked to a gold uncertainty:** Could you clarify: A logo / brand identity is requested?; How many distinct initial logo concepts would you like to review (e.g., 2 or 3)?; Will your team provide all the copy and documentation, or should we write it?; What specific features and user flows must be completed for the Beta launch on 1 March?
