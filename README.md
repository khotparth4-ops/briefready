# BriefReady — Evidence-Backed Project Brief Reviewer

BriefReady turns a messy client project request (WhatsApp message or email, in English, Hindi, or Hinglish) into a side-by-side scope review, an editable project brief, a deliverables checklist, and prioritized client questions — **without inventing client requirements**.

## Core Guarantee: Never Present Guesses as Facts

1. **Code-Verified Quotes (3-Tier Offset Verification):** Every `Confirmed` or `Unclear` finding is checked against the exact original text by `shared/verify.js`:
   - **Tier 1 (Exact):** Case-preserving `indexOf` with a minimum-length guard (blocks trivial 1-character matches like `"a"`).
   - **Tier 2 (Normalized):** Normalizes smart quotes, dashes, case, and whitespace, then maps offsets back to exact character indices in the original text via an `indexMap`.
   - **Tier 3 (Fuzzy):** Character-bigram Dice similarity `>= 0.90` over a flexible sliding window (`len - 2` to `len + 2`) for minor typos on quotes `>= 6` characters.
   - **Automatic Downgrade:** Any AI-suggested item whose quote cannot be verified in the original text is automatically downgraded to `Unclear` (`verified: false`, no quote, labeled *"AI suggestion, not found in your text"*). `Missing` items never carry quotes.
2. **Deterministic Brief & Quote-Guarded UI:** All 10 brief fields are built deterministically in `shared/brief.js` **solely from items where `status === 'confirmed' && verified === true`**. Everything else defaults to `"To be confirmed"`. The AI never populates the brief directly. In the UI, unquoted items cannot be marked `Confirmed`, manual brief edits carry provenance badges (*"edited by you"* / *"added by you, not from the client's request"*), and Expectation Gap Cards are explicitly stamped *"Possible readings, not facts"* and excluded from the brief.
3. **Zero-Hallucination Scope Desk Intelligence:**
   - English + Hindi/Hinglish vague-term detector (24+ terms + `"like <Brand>"`).
   - 32-key project-type decision templates (`website`, `mobile-app`, `logo-branding`, `video`, `content-writing`, `other`).
   - Scope & Payment Red-Flag Detector (11 English/Hinglish patterns with copyable polite counter-replies).
   - Deterministic Clarity Score (0–100), clickable Decision Heatmap, Mon–Sat Holiday Deadline Reality Check, and Markdown + WhatsApp plain-text (`*bold*`) multi-tone (`Friendly` / `Formal` / `Hinglish`) exports.

4. **Hardened AI layer (merged from briefready-main):** the request is sent between random, unguessable boundary markers (prompt-injection defence); the prompt follows the evaluation-driven v3 rules; AI-reported **contradictions** are verified quote-for-quote and hold both sides out of the brief with a "which takes priority?" question; `GEMINI_FALLBACK_MODELS` is tried when the primary model is overloaded or hangs (the primary gets 60% of the 20 s budget, the backup the rest). See [DEBATE.md](DEBATE.md). Measured against a 120-request gold dataset: [server/eval/README.md](server/eval/README.md).

---

## Tech Stack & Architecture

- **Frontend (`client/`):** React 19, Vite 6, Tailwind CSS v4, Lucide Icons
- **Backend (`server/` & `api/`):** Node.js (ESM), Express, Zod, Google Gemini API (`@google/genai`), Vercel Serverless Functions
- **Shared Core (`shared/`):** Zero-dependency pure-JS ESM engine imported by `server/`, `api/`, and `client/` (enables identical offline rules-only fallback in Express, Vercel, and directly in the browser)
- **Tests (`server/tests/`):** Node built-in test runner (`node --test`)

---

## Getting Started (Local)

### 1. Environment Variables (Optional for Rules-Only Mode)

BriefReady works out of the box in **offline rules-only mode** with no API key. To enable Google Gemini AI extraction on the backend:

```bash
cd server
cp .env.example .env
# Edit server/.env and set:
# GEMINI_API_KEY=your_real_key_from_aistudio
# GEMINI_MODEL=gemini-3.5-flash-lite   (optional, defaults to gemini-3.5-flash-lite)
# PORT=4000                       (optional, defaults to 4000)
```

> **Security:** `GEMINI_API_KEY` is read **strictly on the backend** (`server/` and `api/`). It is never exposed to the browser and never entered in the UI.

### 2. Run Locally

On Windows, you can run `start.bat` from the repository root, or start both servers manually:

```bash
# Terminal 1 — Backend (http://localhost:4000)
cd server
npm install
npm run dev

# Terminal 2 — Frontend (http://localhost:5173)
cd client
npm install
npm run dev
```

If the backend is stopped or unreachable, the frontend automatically falls back to the local `shared/` rules-only engine and shows a clear banner.

---

## Deploying to Vercel

The repository includes a root `vercel.json` that builds `client/dist` and serves `api/analyze.js` and `api/health.js` as serverless functions.

1. Import the repository in Vercel.
2. (Optional) Add `GEMINI_API_KEY` in **Project Settings → Environment Variables**. Without it, Vercel serves rules-only reviews automatically.
3. Deploy — `GET /api/health` and `POST /api/analyze` work immediately.

---

## Running Tests & Production Build

From the repository root:

```bash
# Run all unit, API, and frontend client/accessibility tests
npm --prefix server test

# Verify production frontend build
npm --prefix client run build
```

---

## Privacy & Data Handling

- **Zero Server Logging:** Request text is never logged to console or stored on the server.
- **Outbound PII Masking (Default ON):** Before sending text to Google Gemini, `shared/pii.js` masks email addresses and phone numbers (without corrupting ISO dates like `2026-01-20` or budgets like `₹25,000`), then restores masked tokens locally before quote verification.
- **Device-Only Drafts:** Your working draft is saved only in your browser's `localStorage` and cleared immediately when you click **Start new**.

## Security

Threat model: anonymous users, no accounts or database. The assets are the client's request text (may contain personal data) and the Gemini key/quota.

| Risk | Control | Where |
|---|---|---|
| Prompt injection ("ignore previous rules…") | Request sent between random per-call markers and declared untrusted data; every AI claim must quote the request verbatim or it is downgraded | `server/src/services/geminiService.js`, `shared/verify.js` |
| AI invents requirements | Brief built in code from verified confirmed items only; contradictory statements held as unclear | `shared/brief.js`, `shared/merge.js` |
| Oversized / malformed input | 5,000-char limit, Zod validation at the API boundary, generic error messages | `server/src/schemas/briefSchema.js` |
| Quota abuse | Per-IP rate limit for AI calls (per serverless instance — see comment) | `server/src/services/analyzeHandler.js` |
| XSS / clickjacking | No raw HTML rendering; strict CSP (`script-src 'self'`) on the app, `frame-ancestors 'none'`, `nosniff` | `vercel.json` |
| Caching of private text | `Cache-Control: no-store` on API responses | `vercel.json` |
| Key exposure | Key read only on the server; never sent to or entered in the browser (tested) | `server/tests/frontend.test.js` |
| Vulnerable dependencies | `npm audit` in CI (0 known vulnerabilities; zod upgraded to 4.6.7 for a memory-exhaustion advisory) | `.github/workflows/ci.yml` |

---

## AI & Tools Disclosure

- **Google Gemini API (`@google/genai`, default `gemini-3.5-flash-lite`)** is used on the backend for structured requirement extraction when `GEMINI_API_KEY` is configured.
- Every AI response is validated with **Zod** (`server/src/schemas/briefSchema.js`), checked against the original text by the deterministic 3-tier quote verifier (`shared/verify.js`), and merged with the deterministic rules and template engine (`shared/merge.js`, `shared/brief.js`).

---

## Known Limitations

- **Rules-Only Mode Depth:** Without a Gemini API key, extraction relies on deterministic regex and template heuristics; unusual phrasings or implicit domain nuances are caught better when AI mode is enabled.
- **Single-Message Scope:** BriefReady analyzes one pasted request up to 5,000 characters at a time and does not track multi-message revision threads or audio/image OCR.
- **Deadline Math:** The Mon–Sat working-day check uses a preloaded list of major Indian public holidays (editable in the Insights panel) and estimates effort heuristically as working days per core scope unit.
