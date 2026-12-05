import { describe, it } from "node:test";
import assert from "node:assert/strict";

import {
  analyzeRequestSchema,
  analyzeResponseSchema,
  geminiResponseJsonSchema,
  reviewSchema,
} from "../src/schemas/briefSchema.js";
import {
  PLACEHOLDER_API_KEY,
  hasConfiguredApiKey,
} from "../src/services/geminiService.js";
import {
  FALLBACK_REASON,
  getHealthPayload,
  handleAnalyzeRequest,
} from "../src/services/analyzeHandler.js";
import vercelAnalyzeHandler from "../../api/analyze.js";
import vercelHealthHandler from "../../api/health.js";

function createMockRes() {
  return {
    statusCode: 200,
    payload: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      this.payload = body;
      return this;
    },
  };
}

describe("Zod schemas and Gemini response schema", () => {
  it("accepts text and legacy requestText, trims, and sets defaults", () => {
    const a = analyzeRequestSchema.parse({
      text: "  Build a modern website quickly.  ",
    });
    assert.equal(a.text, "Build a modern website quickly.");
    assert.equal(a.rulesOnly, false);
    assert.equal(a.maskPii, true);

    const b = analyzeRequestSchema.parse({
      requestText: "Need a 5-page website",
      rulesOnly: true,
      maskPii: false,
    });
    assert.equal(b.text, "Need a 5-page website");
    assert.equal(b.rulesOnly, true);
    assert.equal(b.maskPii, false);
  });

  it("enforces 1..5000 character limit", () => {
    assert.equal(analyzeRequestSchema.safeParse({ text: "" }).success, false);
    assert.equal(analyzeRequestSchema.safeParse({ text: "   " }).success, false);
    assert.equal(
      analyzeRequestSchema.safeParse({ text: "a".repeat(5000) }).success,
      true
    );
    const over = analyzeRequestSchema.safeParse({ text: "a".repeat(5001) });
    assert.equal(over.success, false);
    assert.match(over.error.issues[0].message, /5,000/);
  });

  it("restricts geminiResponseJsonSchema to { projectType, items, contradictions } only", () => {
    const keys = Object.keys(geminiResponseJsonSchema.properties).sort();
    assert.deepEqual(keys, ["contradictions", "items", "projectType"]);
    assert.equal("draftBrief" in geminiResponseJsonSchema.properties, false);
    assert.equal(
      "deliverablesChecklist" in geminiResponseJsonSchema.properties,
      false
    );
  });

  it("enforces quote invariants inside reviewSchema", () => {
    const baseReview = {
      original: "Build a website",
      projectType: "website",
      items: [],
      vagueTerms: [],
      redFlags: [],
      brief: [],
      checklist: [],
      questions: [],
      mode: "rules-only",
      createdAt: new Date().toISOString(),
    };

    const unverifiedConfirmed = {
      ...baseReview,
      items: [
        {
          id: "bad-1",
          category: "deliverable",
          status: "confirmed",
          summary: "Invented item",
          priority: 1,
          source: "llm",
          verified: false,
        },
      ],
    };
    assert.equal(reviewSchema.safeParse(unverifiedConfirmed).success, false);

    const missingWithQuote = {
      ...baseReview,
      items: [
        {
          id: "bad-2",
          category: "budget",
          status: "missing",
          summary: "Budget missing",
          quote: { text: "website", start: 8, end: 15 },
          priority: 1,
          source: "template",
          verified: false,
        },
      ],
    };
    assert.equal(reviewSchema.safeParse(missingWithQuote).success, false);
  });
});

describe("Health check & placeholder API key filtering", () => {
  it("filters missing, empty, whitespace, and placeholder keys", () => {
    assert.equal(hasConfiguredApiKey({}), false);
    assert.equal(hasConfiguredApiKey({ GEMINI_API_KEY: "" }), false);
    assert.equal(hasConfiguredApiKey({ GEMINI_API_KEY: "   " }), false);
    assert.equal(
      hasConfiguredApiKey({ GEMINI_API_KEY: PLACEHOLDER_API_KEY }),
      false
    );
    assert.equal(
      hasConfiguredApiKey({ GEMINI_API_KEY: `  ${PLACEHOLDER_API_KEY}  ` }),
      false
    );
    assert.equal(
      hasConfiguredApiKey({ GEMINI_API_KEY: "AIzaSy-real-looking-key" }),
      true
    );
  });

  it("returns standardized health payload", () => {
    const payload = getHealthPayload("briefready-server", {
      GEMINI_API_KEY: PLACEHOLDER_API_KEY,
    });
    assert.deepEqual(payload, {
      ok: true,
      service: "briefready-server",
      hasApiKey: false,
      provider: "Google Gemini",
    });
  });

  it("api/health.js filters placeholder key consistently", () => {
    const prev = process.env.GEMINI_API_KEY;
    try {
      process.env.GEMINI_API_KEY = PLACEHOLDER_API_KEY;
      const res = createMockRes();
      vercelHealthHandler({}, res);
      assert.equal(res.statusCode, 200);
      assert.equal(res.payload.ok, true);
      assert.equal(res.payload.service, "briefready-vercel");
      assert.equal(res.payload.hasApiKey, false);
      assert.equal(res.payload.provider, "Google Gemini");
    } finally {
      if (prev === undefined) delete process.env.GEMINI_API_KEY;
      else process.env.GEMINI_API_KEY = prev;
    }
  });
});

describe("handleAnalyzeRequest validation & Acceptance #4 rules-only fallback", () => {
  it("returns 400 on malformed JSON, empty text, or >5000 chars", async () => {
    const badJson = await handleAnalyzeRequest("{not valid json");
    assert.equal(badJson.status, 400);
    assert.match(badJson.body.error, /Malformed JSON/i);

    const arrayBody = await handleAnalyzeRequest(["not", "an", "object"]);
    assert.equal(arrayBody.status, 400);

    const empty = await handleAnalyzeRequest({ text: "   " });
    assert.equal(empty.status, 400);

    const tooLong = await handleAnalyzeRequest({ text: "a".repeat(5001) });
    assert.equal(tooLong.status, 400);
  });

  it("returns 200 rules-only when rulesOnly is true with null fallbackReason", async () => {
    const res = await handleAnalyzeRequest(
      { text: "Build a modern website quickly.", rulesOnly: true },
      { env: {} }
    );
    assert.equal(res.status, 200);
    assert.equal(res.body.fallbackReason, null);
    assert.equal(res.body.review.mode, "rules-only");
    assert.equal(analyzeResponseSchema.safeParse(res.body).success, true);
  });

  it("falls back to 200 rules-only when GEMINI_API_KEY is missing or placeholder", async () => {
    for (const env of [{}, { GEMINI_API_KEY: PLACEHOLDER_API_KEY }]) {
      const res = await handleAnalyzeRequest(
        { text: "Build a modern website quickly." },
        { env }
      );
      assert.equal(res.status, 200);
      assert.equal(res.body.review.mode, "rules-only");
      assert.equal(res.body.fallbackReason, FALLBACK_REASON);
      assert.equal(analyzeResponseSchema.safeParse(res.body).success, true);
    }
  });
});

describe("handleAnalyzeRequest AI mode: outbound PII masking, quote verification & privacy", () => {
  it("masks PII outbound, preserves ISO dates, unmasks before verifyQuote, and downgrades invented quotes", async () => {
    const original =
      "We need a website by 2026-01-20. Approvals go through owner@bakery.in or +91 98765 43210.";

    let receivedByModel = null;
    const mockCallGemini = async (textForModel) => {
      receivedByModel = textForModel;
      return {
        projectType: "website",
        items: [
          {
            category: "constraint",
            status: "confirmed",
            summary: "Approvals handled via client email",
            quote: "Approvals go through [EMAIL_1]",
            priority: 2,
          },
          {
            category: "deliverable",
            status: "confirmed",
            summary: "Free SEO package included",
            quote: "includes free SEO forever",
            priority: 2,
          },
        ],
      };
    };

    const res = await handleAnalyzeRequest(
      { text: original, maskPii: true },
      {
        env: { GEMINI_API_KEY: "test-valid-key" },
        callGemini: mockCallGemini,
      }
    );

    assert.equal(res.status, 200);
    assert.equal(res.body.fallbackReason, null);
    assert.equal(res.body.review.mode, "ai");
    assert.equal(res.body.review.original, original);
    assert.equal(analyzeResponseSchema.safeParse(res.body).success, true);

    // Outbound text must mask email & phone, but keep ISO date intact
    assert.equal(receivedByModel.includes("owner@bakery.in"), false);
    assert.equal(receivedByModel.includes("+91 98765 43210"), false);
    assert.equal(receivedByModel.includes("[EMAIL_1]"), true);
    assert.equal(receivedByModel.includes("[PHONE_1]"), true);
    assert.equal(receivedByModel.includes("2026-01-20"), true);

    // Masked quote returned by AI must be restored and verified against exact original offsets
    const emailItem = res.body.review.items.find(
      (i) => i.summary === "Approvals handled via client email"
    );
    assert.ok(emailItem, "Expected verified email constraint item");
    assert.equal(emailItem.status, "confirmed");
    assert.equal(emailItem.verified, true);
    assert.equal(
      original.slice(emailItem.quote.start, emailItem.quote.end),
      "Approvals go through owner@bakery.in"
    );

    // Invented AI quote must be downgraded to unclear and NEVER appear in brief
    const inventedItem = res.body.review.items.find(
      (i) => i.summary === "Free SEO package included"
    );
    assert.ok(inventedItem);
    assert.equal(inventedItem.status, "unclear");
    assert.equal(inventedItem.verified, false);
    assert.equal(inventedItem.quote, undefined);
    for (const field of res.body.review.brief) {
      assert.equal(field.value.includes("SEO"), false);
    }
  });

  it("sends unmasked text when maskPii is explicitly false", async () => {
    const original = "Website needed, email me at owner@bakery.in.";
    let receivedByModel = null;

    const res = await handleAnalyzeRequest(
      { text: original, maskPii: false },
      {
        env: { GEMINI_API_KEY: "test-valid-key" },
        callGemini: async (textForModel) => {
          receivedByModel = textForModel;
          return { projectType: "website", items: [] };
        },
      }
    );

    assert.equal(res.status, 200);
    assert.equal(receivedByModel, original);
  });

  it("falls back to rules-only on AI error and never logs request text", async () => {
    const secretText = "Build a website for SECRET_CLIENT_TOKEN_XYZ urgently.";
    const logged = [];
    const spyLogger = {
      error: (...args) => logged.push(args.join(" ")),
    };

    const res = await handleAnalyzeRequest(
      { text: secretText },
      {
        env: { GEMINI_API_KEY: "test-valid-key" },
        callGemini: async () => {
          const err = new Error(`Upstream failed on: ${secretText}`);
          err.code = "GEMINI_TIMEOUT";
          throw err;
        },
        logger: spyLogger,
      }
    );

    assert.equal(res.status, 200);
    assert.equal(res.body.review.mode, "rules-only");
    assert.equal(res.body.fallbackReason, FALLBACK_REASON);
    assert.equal(analyzeResponseSchema.safeParse(res.body).success, true);

    assert.equal(logged.length, 1);
    assert.equal(logged[0].includes("SECRET_CLIENT_TOKEN_XYZ"), false);
    assert.match(logged[0], /GEMINI_TIMEOUT/);
  });
});

describe("Vercel api/analyze.js serverless handler", () => {
  it("returns 405 for non-POST methods", async () => {
    const res = createMockRes();
    await vercelAnalyzeHandler({ method: "GET" }, res);
    assert.equal(res.statusCode, 405);
  });

  it("handles stringified JSON body and returns 400 on malformed JSON", async () => {
    const badRes = createMockRes();
    await vercelAnalyzeHandler({ method: "POST", body: "{broken" }, badRes);
    assert.equal(badRes.statusCode, 400);

    const okRes = createMockRes();
    await vercelAnalyzeHandler(
      {
        method: "POST",
        body: JSON.stringify({
          text: "Build a modern website quickly.",
          rulesOnly: true,
        }),
      },
      okRes
    );
    assert.equal(okRes.statusCode, 200);
    assert.equal(okRes.payload.review.mode, "rules-only");
    assert.equal(analyzeResponseSchema.safeParse(okRes.payload).success, true);
  });
});
