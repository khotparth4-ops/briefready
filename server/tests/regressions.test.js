import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { Readable } from "node:stream";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import {
  DEFAULT_HOLIDAYS,
  TBC,
  buildDecisionHeatmap,
  checkDeadlineReality,
  detectVagueTerms,
  maskPII,
  mergeReview,
  parseTargetDate,
  runRulesEngine,
  runRulesOnlyReview,
  verifyQuote,
} from "../../shared/index.js";
import {
  analyzeRequestSchema,
  llmRawResponseSchema,
} from "../src/schemas/briefSchema.js";
import {
  getAiRateBucketCount,
  handleAnalyzeRequest,
  resetAiRateLimit,
} from "../src/services/analyzeHandler.js";
import { app } from "../src/index.js";
import vercelAnalyzeHandler from "../../api/analyze.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, "../..");

function createMockRes() {
  return {
    statusCode: 200,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
  };
}

describe("v2 Review Findings Regression Tests", () => {
  it("TRUTH-BR-01: unverified hallucinated AI items never suppress missing template decisions or mark heatmap unclear", () => {
    const original = "Build a modern website quickly.";
    const rulesResult = runRulesEngine(original);
    const review = mergeReview({
      original,
      rulesResult,
      llmResult: {
        projectType: "website",
        items: [
          {
            category: "budget",
            status: "confirmed",
            summary: "Budget is ₹50,000",
            quote: "₹50,000",
            priority: 1,
          },
        ],
      },
      mode: "ai",
    });

    assert.ok(
      review.items.some((i) => i.id === "tpl-budget" && i.status === "missing"),
      "tpl-budget missing decision must not be suppressed by unverified AI item"
    );
    const heatmap = buildDecisionHeatmap(review);
    const budgetCell = heatmap.find((c) => c.key === "budget");
    assert.equal(budgetCell?.status, "missing");
  });

  it("TRUTH-BR-02: contradictory LLM projectType does not inject false label into brief.projectType", () => {
    const original = "Build a modern website quickly.";
    const rulesResult = runRulesEngine(original);
    const review = mergeReview({
      original,
      rulesResult,
      llmResult: {
        projectType: "mobile-app",
        items: [
          {
            category: "deliverable",
            status: "confirmed",
            summary: "Website requested",
            quote: "website",
            priority: 1,
          },
        ],
      },
      mode: "ai",
    });

    assert.equal(review.projectType, "website");
    const ptField = review.brief.find((b) => b.key === "projectType");
    assert.equal(ptField?.value, "Website");
  });

  it("TRUTH-BR-03 & SPEC-SPEC-01: rules engine rejects 24/7, 50/50, 3/4 pages, '2 may be', payment as contentOwner, and 'contact us' as Page", () => {
    const r1 = runRulesOnlyReview(
      "We need a website with 24/7 support, 50/50 split, and 3/4 pages. Also 2 may be good."
    );
    const confirmedDeadlines = r1.items.filter(
      (i) => i.category === "deadline" && i.status === "confirmed"
    );
    assert.equal(confirmedDeadlines.length, 0);
    assert.equal(r1.brief.find((b) => b.key === "deadline")?.value, TBC);

    const r2 = runRulesOnlyReview(
      "Need a website. We will send payment after launch."
    );
    assert.equal(r2.brief.find((b) => b.key === "contentOwner")?.value, TBC);

    const r3 = runRulesOnlyReview(
      "Need a website. Please contact us for details."
    );
    assert.equal(
      r3.items.some(
        (i) =>
          i.category === "page" &&
          i.quote?.text.toLowerCase() === "contact"
      ),
      false
    );
  });

  it("TRUTH-BR-04: mergeReview blocks LLM from confirming vague terms and deduplicates cross-category overlapping spans", () => {
    const orig1 = "Build a simple website.";
    const rev1 = mergeReview({
      original: orig1,
      rulesResult: runRulesEngine(orig1),
      llmResult: {
        projectType: "website",
        items: [
          {
            category: "deliverable",
            status: "confirmed",
            summary: "Simple deliverable",
            quote: "simple",
            priority: 1,
          },
        ],
      },
      mode: "ai",
    });
    assert.equal(
      rev1.items.some(
        (i) => i.status === "confirmed" && i.quote?.text.toLowerCase() === "simple"
      ),
      false
    );
    assert.equal(
      rev1.brief.find((b) => b.key === "deliverables")?.value.toLowerCase().includes("simple"),
      false
    );

    const orig2 = "We need a website with user login.";
    const rev2 = mergeReview({
      original: orig2,
      rulesResult: runRulesEngine(orig2),
      llmResult: {
        projectType: "website",
        items: [
          {
            category: "other",
            status: "unclear",
            summary: "Website details unclear",
            quote: "website",
            priority: 2,
          },
        ],
      },
      mode: "ai",
    });
    const websiteItems = rev2.items.filter(
      (i) => i.quote?.text.toLowerCase() === "website"
    );
    assert.equal(websiteItems.length, 1);
    assert.equal(websiteItems[0].status, "confirmed");
  });

  it("TRUTH-BR-06 & SEC-SEC-03: llmRawResponseSchema accepts null optional fields, clamps priority, and enforces item/quote bounds", () => {
    const parsed = llmRawResponseSchema.safeParse({
      projectType: "website",
      items: [
        {
          category: "budget",
          status: "missing",
          summary: "Budget missing",
          quote: null,
          reason: null,
          question: null,
          priority: 99,
        },
      ],
    });
    assert.equal(parsed.success, true);
    assert.equal(parsed.data.items[0].quote, undefined);
    assert.equal(parsed.data.items[0].priority, 3);

    const tooMany = llmRawResponseSchema.safeParse({
      projectType: "website",
      items: Array.from({ length: 51 }, (_, i) => ({
        category: "other",
        status: "missing",
        summary: `Item ${i}`,
        priority: 2,
      })),
    });
    assert.equal(tooMany.success, false);
  });

  it("SEC-SEC-02 & TRUTH-BR-07: maskPII masks landline/toll-free/spaced phones while preserving datetimes and budget ranges", () => {
    assert.equal(maskPII("022-24567890").maskedText, "[PHONE_1]");
    assert.equal(maskPII("080-12345678").maskedText, "[PHONE_1]");
    assert.equal(maskPII("+1-800-5550199").maskedText, "[PHONE_1]");
    assert.equal(maskPII("98 76 54 32 10").maskedText, "[PHONE_1]");
    assert.equal(maskPII("+91 98 76 54 32 10").maskedText, "[PHONE_1]");

    assert.equal(
      maskPII("Launch on 2026-01-20 14:30 please").maskedText,
      "Launch on 2026-01-20 14:30 please"
    );
    assert.equal(
      maskPII("Launch on 20-01-2026 10:00 please").maskedText,
      "Launch on 20-01-2026 10:00 please"
    );
    assert.equal(
      maskPII(
        "Budget is Rs 10000-20000, launch 2026-01-20, call +91 98765 43210 or email test@example.com"
      ).maskedText,
      "Budget is Rs 10000-20000, launch 2026-01-20, call [PHONE_1] or email [EMAIL_1]"
    );
  });

  it("TRUTH-BR-08 & SEC-SEC-03: verifyQuote preserves Unicode offsets, blocks altered digits/mid-word fuzzy matches, and stays fast on 5k chars", () => {
    const unicodeCheck = verifyQuote(
      'İstanbul bakery needs "modern"   website',
      '"modern" website'
    );
    assert.equal(unicodeCheck.found, true);
    assert.equal(unicodeCheck.quote.text, '"modern"   website');

    const alteredDigits = verifyQuote(
      "Budget is ₹25,000 for bakery website",
      "Budget is ₹95,000 for bakery website"
    );
    assert.equal(alteredDigits.found, false);

    const midWord = verifyQuote("Supermarket website", "upermarkett");
    if (midWord.found) {
      assert.equal(midWord.quote.text, "Supermarket", "Tier 3 must never return mid-word slice 'upermarket'");
    }
    const midWordShort = verifyQuote("Supermarket website", "permarkett");
    assert.equal(midWordShort.found, false);

    // Performance regression test: 20 unverified 200-char quotes on 5,000-char text
    const bigText = "We need a website with pages and features for our shop. ".repeat(90);
    const fakeQuote = "Completely unrelated invented sentence that does not exist ".repeat(3);
    const t0 = performance.now();
    for (let i = 0; i < 20; i += 1) {
      verifyQuote(bigText, fakeQuote);
    }
    const elapsedMs = performance.now() - t0;
    assert.ok(elapsedMs < 300, `Expected <300ms for 20 unverified quotes, took ${elapsedMs.toFixed(1)}ms`);
  });

  it("TRUTH-BR-09: checkDeadlineReality formats local targetDate without UTC shift and parseTargetDate rejects invalid dates", () => {
    const review = runRulesOnlyReview("Need website by 2026-01-20.");
    const check = checkDeadlineReality(
      review,
      DEFAULT_HOLIDAYS,
      new Date(2026, 0, 1)
    );
    assert.equal(check.targetDate, "2026-01-20");

    assert.equal(parseTargetDate("99/99"), null);
    assert.equal(parseTargetDate("32 January"), null);
    assert.equal(parseTargetDate("31/02/2026"), null);
  });

  it("TRUTH-BR-10: detectVagueTerms does not flag 'would like Login' as brand reference", () => {
    const vague = detectVagueTerms(
      "We would like Login and Pricing pages for our website."
    );
    assert.equal(
      vague.some((v) => v.term.toLowerCase() === "like login"),
      false
    );
  });

  it("SEC-SEC-06: analyzeRequestSchema bounds untrimmed whitespace-padded request strings", () => {
    const padded = " ".repeat(20050) + "Build a website";
    const parsed = analyzeRequestSchema.safeParse({ text: padded });
    assert.equal(parsed.success, false);
  });

  it("SEC-SEC-04 & SPEC-SPEC-05: api/analyze.js catches req.body getter throws and handleAnalyzeRequest rate-limits AI mode", async () => {
    const req = {
      method: "POST",
      headers: {},
      get body() {
        throw new Error("Invalid JSON");
      },
    };
    const res = createMockRes();
    await vercelAnalyzeHandler(req, res);
    assert.equal(res.statusCode, 400);
    assert.match(res.body.error, /Malformed JSON/i);

    resetAiRateLimit();
    const env = { GEMINI_API_KEY: "AIzaSyRealTestKeyForRateLimit12345" };
    const callGemini = async () => ({ projectType: "website", items: [] });

    const r1 = await handleAnalyzeRequest(
      { text: "Build a website" },
      { env, callGemini, clientIp: "10.0.0.1", rateLimit: { maxRequests: 2, windowMs: 60_000 } }
    );
    const r2 = await handleAnalyzeRequest(
      { text: "Build a website" },
      { env, callGemini, clientIp: "10.0.0.1", rateLimit: { maxRequests: 2, windowMs: 60_000 } }
    );
    const r3 = await handleAnalyzeRequest(
      { text: "Build a website" },
      { env, callGemini, clientIp: "10.0.0.1", rateLimit: { maxRequests: 2, windowMs: 60_000 } }
    );
    assert.equal(r1.status, 200);
    assert.equal(r2.status, 200);
    assert.equal(r3.status, 429);

    // Rules-only mode is not blocked by AI rate limit
    const rRules = await handleAnalyzeRequest(
      { text: "Build a website", rulesOnly: true },
      { env, callGemini, clientIp: "10.0.0.1", rateLimit: { maxRequests: 2, windowMs: 60_000 } }
    );
    assert.equal(rRules.status, 200);
    resetAiRateLimit();
  });

  it("SEC-SEC-01 & SEC-SEC-08: Express returns 413 JSON without stack traces and sets baseline security headers", async () => {
    const invokeApp = ({ method = "GET", url = "/", headers = {}, body = "" }) =>
      new Promise((resolve, reject) => {
        const req = Readable.from(body ? [Buffer.from(body, "utf8")] : []);
        req.method = method;
        req.url = url;
        req.headers = { ...headers };
        req.socket = { remoteAddress: "127.0.0.1" };
        req.connection = req.socket;

        const resHeaders = {};
        const chunks = [];
        const res = {
          statusCode: 200,
          setHeader(k, v) {
            resHeaders[k.toLowerCase()] = v;
          },
          getHeader(k) {
            return resHeaders[k.toLowerCase()];
          },
          removeHeader(k) {
            delete resHeaders[k.toLowerCase()];
          },
          writeHead(code, hdrs = {}) {
            this.statusCode = code;
            for (const [k, v] of Object.entries(hdrs)) {
              resHeaders[k.toLowerCase()] = v;
            }
            return this;
          },
          write(chunk) {
            chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk)));
            return true;
          },
          end(chunk) {
            if (chunk) {
              chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk)));
            }
            resolve({
              status: this.statusCode,
              headers: resHeaders,
              text: Buffer.concat(chunks).toString("utf8"),
            });
          },
        };

        app(req, res, (err) => {
          if (err) reject(err);
        });
      });

    const healthRes = await invokeApp({ method: "GET", url: "/api/health" });
    assert.equal(healthRes.status, 200);
    assert.equal(healthRes.headers["x-powered-by"], undefined);
    assert.equal(healthRes.headers["x-content-type-options"], "nosniff");
    assert.equal(healthRes.headers["x-frame-options"], "DENY");
    assert.equal(
      healthRes.headers["referrer-policy"],
      "strict-origin-when-cross-origin"
    );

    // >1MB payload triggers 413 JSON with no stack trace or filesystem path
    const hugeBody = JSON.stringify({ text: "a".repeat(1_200_000) });
    const bigRes = await invokeApp({
      method: "POST",
      url: "/api/analyze",
      headers: {
        "content-type": "application/json",
        "content-length": String(Buffer.byteLength(hugeBody)),
      },
      body: hugeBody,
    });
    assert.equal(bigRes.status, 413);
    assert.match(bigRes.headers["content-type"] || "", /application\/json/i);
    assert.equal(/raw-body|C:\\|PayloadTooLargeError/.test(bigRes.text), false);
    const json = JSON.parse(bigRes.text);
    assert.match(json.error, /too large/i);
  });

  it("SEC-SEC-05 & SPEC-SPEC-03: .gitignore ignores .env.* overrides and server/.env.example documents GEMINI_MODEL", () => {
    const gitignore = fs.readFileSync(path.join(repoRoot, ".gitignore"), "utf8");
    assert.ok(gitignore.includes(".env.*"));
    assert.ok(gitignore.includes("!.env.example"));

    const envExample = fs.readFileSync(
      path.join(repoRoot, "server/.env.example"),
      "utf8"
    );
    assert.ok(envExample.includes("GEMINI_MODEL="));
  });

  it("SEC-NEW-SEC-09: Express route uses req.ip (not raw x-forwarded-for) and aiRateBuckets is strictly capped at 1000 entries", async () => {
    const routeSrc = fs.readFileSync(
      path.join(repoRoot, "server/src/routes/analyze.js"),
      "utf8"
    );
    assert.equal(/x-forwarded-for/i.test(routeSrc), false);
    assert.ok(routeSrc.includes("req.ip"));

    resetAiRateLimit();
    const env = { GEMINI_API_KEY: "AIzaSyRealTestKeyForBucketCap12345" };
    const callGemini = async () => ({ projectType: "website", items: [] });
    const now = Date.now();
    for (let i = 0; i < 1050; i += 1) {
      await handleAnalyzeRequest(
        { text: "Build a website" },
        {
          env,
          callGemini,
          clientIp: `192.0.2.${i}`,
          rateLimit: { maxRequests: 20, windowMs: 60_000, now },
        }
      );
    }
    assert.ok(
      getAiRateBucketCount() <= 1000,
      `Expected <= 1000 rate buckets, got ${getAiRateBucketCount()}`
    );
    resetAiRateLimit();
  });

  it("AUDIT-5: a vague word repeated in the request becomes one review item, every occurrence still highlighted", () => {
    const text = "Need the site ASAP. Really, asap please. Modern look, very modern.";
    const r = runRulesOnlyReview(text);
    const vague = r.items.filter((i) => i.summary.startsWith("Vague term"));
    assert.deepEqual(vague.map((i) => i.quote.text.toLowerCase()).sort(), ["asap", "modern"]);
    assert.equal(r.vagueTerms.length, 4);
  });
});
