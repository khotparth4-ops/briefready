import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { analyzeRequest, OFFLINE_FALLBACK_MESSAGE, RATE_LIMIT_FALLBACK_MESSAGE } from "../../client/src/api/analyze.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const clientSrcDir = path.resolve(__dirname, "../../client/src");

function readAllClientSourceFiles(dir) {
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...readAllClientSourceFiles(full));
    } else if (/\.(jsx?|css)$/.test(entry.name)) {
      results.push({ path: full, name: entry.name, content: fs.readFileSync(full, "utf8") });
    }
  }
  return results;
}

describe("Client API offline fallback, AbortController & validation", () => {
  it("falls back cleanly to local shared/ runRulesOnlyReview when backend fetch fails", async () => {
    const originalFetch = globalThis.fetch;
    globalThis.fetch = async () => {
      throw new TypeError("fetch failed");
    };
    try {
      const result = await analyzeRequest("Build a modern website quickly.");
      assert.equal(result.review.mode, "rules-only");
      assert.equal(result.fallbackReason, OFFLINE_FALLBACK_MESSAGE);
      assert.ok(result.review.items.some((i) => i.status === "confirmed" && i.verified));
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  it("rethrows AbortError without triggering fallback when cancelled", async () => {
    const originalFetch = globalThis.fetch;
    globalThis.fetch = async (_url, init) => {
      const err = new Error("Aborted");
      err.name = "AbortError";
      if (init?.signal?.aborted) throw err;
      throw err;
    };
    try {
      const controller = new AbortController();
      controller.abort();
      await assert.rejects(
        () => analyzeRequest("Build a modern website quickly.", { signal: controller.signal }),
        (err) => err?.name === "AbortError"
      );
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  it("on 429 shows the rate-limit reason, not 'offline', and still returns a rules-only review", async () => {
    const originalFetch = globalThis.fetch;
    try {
      globalThis.fetch = async () => ({ ok: false, status: 429, json: async () => ({ error: "Too many AI analysis requests." }) });
      const r = await analyzeRequest("Build a modern website quickly.");
      assert.equal(r.review.mode, "rules-only");
      assert.equal(r.fallbackReason, "Too many AI analysis requests.");

      globalThis.fetch = async () => ({ ok: false, status: 429, json: async () => { throw new SyntaxError("not json"); } });
      assert.equal((await analyzeRequest("Build a website")).fallbackReason, RATE_LIMIT_FALLBACK_MESSAGE);
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  it("surfaces 400 validation errors instead of falling back", async () => {
    const originalFetch = globalThis.fetch;
    globalThis.fetch = async () => ({
      ok: false,
      status: 400,
      json: async () => ({ error: "Custom validation error from server." }),
    });
    try {
      await assert.rejects(
        () => analyzeRequest("Build a website"),
        /Custom validation error from server\./
      );
    } finally {
      globalThis.fetch = originalFetch;
    }
  });
});

describe("Acceptance #6 & Security Audit: Accessibility, Contrast, Dead Files, No Browser Key", () => {
  const files = readAllClientSourceFiles(clientSrcDir);
  const allCode = files.map((f) => f.content).join("\n");

  it("has deleted all 5 dead files from client/src/", () => {
    const deadPaths = [
      "api/analyzeClient.js",
      "components/OriginalRequestPanel.jsx",
      "components/ReviewFindings.jsx",
      "components/DeliverablesChecklist.jsx",
      "utils/formatMarkdown.js",
    ];
    for (const rel of deadPaths) {
      assert.equal(
        fs.existsSync(path.join(clientSrcDir, rel)),
        false,
        `Dead file still exists: ${rel}`
      );
    }
  });

  it("never references GEMINI_API_KEY or browser-side Gemini endpoints in client/src/", () => {
    assert.equal(/GEMINI_API_KEY/.test(allCode), false);
    assert.equal(/generativelanguage\.googleapis\.com/.test(allCode), false);
  });

  it("enforces WCAG AA contrast (zero text-slate-400 on light surfaces)", () => {
    assert.equal(/text-slate-400/.test(allCode), false);
  });

  it("includes required ARIA landmarks, tablists, aria-live, htmlFor, aria-label, and min-w-0", () => {
    assert.ok(allCode.includes('role="tablist"'));
    assert.ok(allCode.includes('role="tab"'));
    assert.ok(allCode.includes('role="tabpanel"'));
    assert.ok(allCode.includes('aria-live="polite"'));
    assert.ok(allCode.includes("htmlFor="));
    assert.ok(allCode.includes("aria-label="));
    assert.ok(allCode.includes("min-w-0"));
    assert.ok(allCode.includes("--breakpoint-desk: 900px"));
  });
});
