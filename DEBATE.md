# briefready-main vs briefready-v2-complete: the debate and the merge

## The two contenders

| | **briefready-main** ("Main") | **briefready-v2-complete** ("V2") |
|---|---|---|
| Frontend source | React shell only (`App.jsx` checks health; "real screens arrive in Phase 4"). The live UI in `site/` is a prebuilt, minified bundle with no source in the repo. | Full React app: request, review, brief, questions, insights panels, login gate, welcome page. |
| AI engine | 2 Gemini calls (extraction, then communication), prompt v3, random injection boundary, contradiction guard, invariants check, impact scoring, readiness score, scope compare, industry lenses | 1 Gemini call, few-shot prompt, merged with a deterministic rules engine and templates |
| Measured quality | 120-request gold dataset. Validation: extraction F1 94.9%, 0% unsupported confirmed items, 4/4 injections resisted | Unit and regression tests only, with no dataset metrics |
| No API key | Returns a canned sample analysis, not the user's text | Real rules-only review of the user's own text (offline, also runs in the browser) |
| Model outages | Fallback model list, cooldown and hedging | None: one model, then rules-only |
| Extras | Blender 3D scroll scene, embeddable engine package | Hinglish vague terms, scope and payment red flags, PII masking, WhatsApp/Markdown export, deadline reality check |
| Deploy | Vercel "services" (site + express) | Plain Vercel: static client + `api/` functions |

## Round 1: "Mine is the better product"

**V2:** A judge clicks the link and sees a working product. Main's React app is a placeholder, and its real UI is a compiled bundle nobody can review or edit, which is a problem under "public source-code repository".

**Main:** Your engine is guesswork. Mine is measured on 120 labelled requests, and every prompt change has a before/after report.

**Verdict:** V2 wins the product. Judging weights "core workflow runs end to end" at 30 points, and Main can't show that from source.

## Round 2: "Mine never lies"

**V2:** Both of us verify quotes in code and build the brief only from confirmed items. Mine also works with zero setup: with no key it reviews *your* text with rules. Without a key, Main shows a canned sample.

**Main:** Your prompt wraps the client text in `"""`. A client message containing `"""` closes the block and can pose as instructions. Mine uses a random boundary per call, and the eval shows 4/4 injections resisted. You also have no contradiction handling: "keep it simple" plus a 40-page feature list leaves both sides confirmed in your brief.

**Verdict:** A split. V2's offline fallback is the better safety net. Main's injection boundary and contradiction guard close real holes in V2.

## Round 3: "Mine is reliable"

**Main:** When Gemini returns 503 or 429, I try the next model. On a busy day, V2 silently drops to rules-only.

**V2:** Your hedging racer is about 120 lines of concurrency for a hackathon app.

**Verdict:** Keep the idea and drop the machinery. A sequential fallback list is about 20 lines.

## What the merge took

Base: **V2**, kept whole. Ported from Main:

1. **Prompt-injection boundary.** The request goes between random `<<<CLIENT_REQUEST_xxxx>>>` markers, and the prompt has a rule that text inside them is data, not instructions (`server/src/services/geminiService.js` → `buildUserPrompt`).
2. **Prompt v3 rules**, the eval-driven ones: one quote supports one status; features stated only in vague words are unclear; suggestions and "maybe" are unclear; missing decisions must be needed by this request.
3. **Contradiction guard.** Gemini now also returns `contradictions` (pairs of quotes). In `shared/merge.js` → `applyContradictionGuard`, both quotes must verify in the original text. Any confirmed item on either side is held as unclear, so it leaves the brief. A priority-1 "which takes priority?" item and question are added. Unverifiable contradictions are dropped.
4. **Model fallback.** `GEMINI_FALLBACK_MODELS` (comma-separated) is tried on 404/429/5xx, a timeout, or empty/cut-off JSON. The primary gets 60% of the 20 s budget, the backup the rest, so latency stays bounded. Production uses `gemini-3.1-flash-lite` as the backup (2-3 s); `gemini-3.5-flash` took 7-25 s and missed its share.

Tests: `server/tests/merged.test.js` adds 6 tests for the ported parts. The full suite has 54 tests, all passing.

## What the merge left out, and why

- **Main's 2-call pipeline, impact scoring and readiness score.** V2 already has priorities, a clarity score and a heatmap. A second AI call roughly doubles latency (Main's median is 26 s).
- **Scope compare, industry lenses, the Blender 3D scene and the engine package.** These are new features that would need new UI. They make good roadmap items.
- **Main's prebuilt `site/` bundle.** It has no source, so it can't be merged.

## Update: the eval harness is ported

Main's 120-request gold dataset and its unchanged scoring code now live in `server/eval/`. A small
adapter (`lib/adapt.js`) feeds merged reviews into main's scorer. The rules-only baseline is measured
(extraction F1 35.4%, the offline floor). The AI config (`gemini-3.5-flash-lite`) scores extraction F1 90.8% (main 94.9%), 1.5% unsupported confirmed, contradictions 100% / 66.7%. Questions were cut from 14.1 to 5.7 per request (relevance 34.8% to 70.9%; main 3.5 / 79.0%) by keeping only core template decisions when the AI runs. Assumption traps went from 7 of 79 to 0 of 79 (main: 1) after an injection guard, a prompt rule for "do not want" items, and a scoring fix; injection resisted is 4 of 4. Grouping same-sentence platform, date, budget and out-of-scope facts then raised extraction precision from about 85% to 88% (F1 91.7% mean over 3 runs; main 94.9%), with 5.4 questions per request at 66.3% relevance. See
[server/eval/README.md](server/eval/README.md).
