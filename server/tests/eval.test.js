import { describe, it } from "node:test";
import assert from "node:assert/strict";

import { mergeReview, runRulesEngine } from "../../shared/index.js";
import { readJsonl, resolveGold, toMainResult, fieldOf } from "../eval/lib/adapt.js";
import { scoreExample } from "../eval/lib/metrics.js";

const gold = await readJsonl(new URL("../eval/dataset/validation.jsonl", import.meta.url));

describe("Eval harness (ported from briefready-main)", () => {
  it("every validation and train gold quote resolves in its request", async () => {
    const train = await readJsonl(new URL("../eval/dataset/train.jsonl", import.meta.url));
    for (const rec of [...gold, ...train]) assert.deepEqual(resolveGold(rec), [], rec.id);
  });

  it("maps template keys and categories onto gold decision fields", () => {
    assert.equal(fieldOf({ templateKey: "payments", category: "constraint" }), "payment_provider");
    assert.equal(fieldOf({ category: "deadline" }), "deadline");
    assert.equal(fieldOf({ category: "other" }), "other");
  });

  it("an AI that returns exactly the gold labels scores perfectly through the adapter", () => {
    const rec = structuredClone(gold.find((g) => g.id === "saas-12"));
    resolveGold(rec);
    const CAT = { deadline: "deadline", budget: "budget", scope_size: "page", feature_details: "feature", content_owner: "content",
      platform: "platform", design_direction: "design", responsibilities: "responsibility", acceptance_criteria: "done-definition" };
    const llmResult = {
      projectType: "other",
      items: [
        ...rec.confirmed.map((g) => ({ category: "other", status: "confirmed", summary: g.title, quote: g.q[0], priority: 2 })),
        ...rec.unclear.map((g) => ({ category: "other", status: "unclear", summary: g.title, quote: g.q[0], priority: 2 })),
        ...rec.missing.filter((m) => CAT[m.field]).map((m) => ({ category: CAT[m.field], status: "missing", summary: m.why, priority: 1 })),
      ],
      contradictions: rec.contradictions.map((c) => ({ quoteA: c.a, quoteB: c.b, reason: c.why })),
    };
    // No rules/template items, so only the AI's echo of gold is scored.
    const review = mergeReview({ original: rec.request, rulesResult: { projectType: "other", items: [], vagueTerms: [], redFlags: [] }, llmResult, mode: "ai" });
    const s = scoreExample(rec, { result: toMainResult(review) });

    assert.equal(s.contradictions.recall, 1, "contradiction pair found via conflictQuote");
    assert.equal(s.contradictions.precision, 1);
    assert.equal(s.trapHits.length, 0);
    assert.equal(s.extraction.fn, 0, `missed: ${s.details.falseNegatives}`);
    // The contradiction guard deliberately holds gold-confirmed sides of a conflict as unclear.
    const guarded = s.details.correct.filter((c) => !c.statusOk);
    assert.ok(guarded.every((c) => c.gold.startsWith("confirmed") && / unclear:/.test(c.pred)));
  });

  it("rules-only review of a real record adapts without errors", () => {
    const rec = structuredClone(gold[0]);
    resolveGold(rec);
    const review = mergeReview({ original: rec.request, rulesResult: runRulesEngine(rec.request) });
    const s = scoreExample(rec, { result: toMainResult(review) });
    assert.equal(s.failed, false);
    assert.ok(s.questions.total > 0);
  });
});
