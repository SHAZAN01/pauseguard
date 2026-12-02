// Runs the browser engine (assets/js/engine.js) in Node on every dataset and prints JSON.
// Used by tests/test_parity.py to prove the website and the Python engine agree.
// Usage: node scripts/parity.mjs
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { createEngine } from "../assets/js/engine.js";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const rules = JSON.parse(readFileSync(join(root, "rules/rules.json"), "utf8"));
const engine = createEngine(rules);
const files = ["sample_messages", "holdout_messages", "holdout2_messages", "holdout_ml_messages"];
const out = [];
for (const f of files) {
  const data = JSON.parse(readFileSync(join(root, "data", f + ".json"), "utf8"));
  for (const m of data) {
    const a = await engine.assess(m.text, m.context || {}, m.lang || null, null);
    out.push({ id: m.id, score: a.score, level: a.level, lang: a.lang, playbook: a.playbook_id, context_score: a.context_score,
      signals: a.hits.map((h) => h.signal_id), actions: a.actions.map((x) => x.key),
      trusted: a.trusted_message, explanation: a.explanation, spans: engine.allSpans(m.text) });
  }
}
process.stdout.write(JSON.stringify(out));
