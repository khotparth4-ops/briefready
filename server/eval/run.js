// Runs the merged engine over a dataset split and caches each Review in runs/<config>/<split>/.
// Usage (from server/):
//   node eval/run.js --config rules-only --split validation
//   node --env-file=.env eval/run.js --config ai --split validation [--model gemini-3.5-flash-lite] [--delay-ms 8000]
// The test split also needs --final, and an approved human review in dataset/manifest.json.
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { parseArgs } from 'node:util';
import { maskPII, mergeReview, runRulesEngine } from '../../shared/index.js';
import { analyzeWithGemini, hasConfiguredApiKey } from '../src/services/geminiService.js';
import { readJsonl } from './lib/adapt.js';

const { values: args } = parseArgs({
  options: {
    config: { type: 'string' },
    split: { type: 'string', default: 'validation' },
    model: { type: 'string' },
    limit: { type: 'string' },
    force: { type: 'boolean', default: false },
    final: { type: 'boolean', default: false },
    concurrency: { type: 'string', default: '2' },
    'delay-ms': { type: 'string', default: '0' },
  },
});

const CONFIGS = ['rules-only', 'ai'];
if (!CONFIGS.includes(args.config)) {
  console.error(`--config must be one of: ${CONFIGS.join(', ')}`);
  process.exit(1);
}
if (args.split === 'test') {
  const manifest = JSON.parse(await readFile(new URL('./dataset/manifest.json', import.meta.url), 'utf8'));
  if (!args.final || manifest.humanReview?.test !== 'approved') {
    console.error('Refusing the TEST split: needs --final and manifest.humanReview.test === "approved".');
    process.exit(1);
  }
}
const ai = args.config === 'ai';
if (ai && !hasConfiguredApiKey()) {
  console.error('GEMINI_API_KEY is required for --config ai (run with --env-file=.env).');
  process.exit(1);
}
// No fallback models in eval, so each result is attributable to one model.
const env = { GEMINI_API_KEY: process.env.GEMINI_API_KEY, GEMINI_MODEL: args.model || process.env.GEMINI_MODEL || '' };
const runName = ai && args.model ? `ai-${args.model}` : args.config;

let records = await readJsonl(new URL(`./dataset/${args.split}.jsonl`, import.meta.url));
if (args.limit) records = records.slice(0, Number(args.limit));
const outDir = new URL(`./runs/${runName}/${args.split}/`, import.meta.url);
await mkdir(outDir, { recursive: true });

const delayMs = Number(args['delay-ms']) || 0;
const queue = [...records];
let done = 0, skipped = 0, failed = 0;

async function analyze(text) {
  const rulesResult = runRulesEngine(text);
  if (!ai) return mergeReview({ original: text, rulesResult, mode: 'rules-only' });
  // Same path as the live handler, minus its silent rules-only fallback: an AI failure must show as a failed run.
  const masked = maskPII(text);
  const llmResult = await analyzeWithGemini(masked.maskedText, { env, timeoutMs: 60_000 });
  return mergeReview({ original: text, rulesResult, llmResult, mode: 'ai', piiReplacements: masked.replacements });
}

async function worker() {
  while (queue.length) {
    const rec = queue.shift();
    const file = new URL(`${rec.id}.json`, outDir);
    if (!args.force && existsSync(file) && !JSON.parse(await readFile(file, 'utf8')).error) {
      skipped++;
      continue;
    }
    const t = Date.now();
    let out;
    try {
      const review = await analyze(rec.request);
      out = { config: runName, id: rec.id, model: ai ? env.GEMINI_MODEL || 'default' : null, durationMs: Date.now() - t, review };
      done++;
    } catch (e) {
      out = { config: runName, id: rec.id, error: `${e.code ?? e.name ?? 'ERROR'}: ${e.message}` };
      failed++;
    }
    await writeFile(file, JSON.stringify(out));
    if (ai) console.log(`${out.error ? '✖' : '✔'} ${rec.id} ${Date.now() - t}ms${out.error ? ' ' + out.error : ''}`);
    if (ai && delayMs && queue.length) await new Promise((r) => setTimeout(r, delayMs));
  }
}

await Promise.all(Array.from({ length: ai ? Number(args.concurrency) : 1 }, worker));
console.log(`${runName} on ${args.split}: ${done} run, ${skipped} cached, ${failed} failed.`);
