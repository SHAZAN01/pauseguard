# Project Architecture Rules (Non-Obvious Only)

- **Dual-engine constraint**: every behavioral change must be made in both `pauseguard/` (Python) and `assets/js/engine.js` (JS), and the parity test must pass. The JS engine is not auto-generated — it is manually kept in sync.
- **`rules/rules.json` is the config plane** for both engines. New signals, floors, typologies, text, and thresholds all go there. The engines contain only plumbing.
- **Granite is optional by design** — the system must produce a full assessment with no LLM. Plan features assuming offline mode is the baseline; LLM is an enhancement layer only.
- **Score computation is multiplicative, not additive** (complementary probability: `keep *= 1 - min(weight, 60)/100`). Safety floors in `rules.json["floors"]` can override the computed score upward only. The score is capped at 99 (never 100).
- **Language detection is rule-based** (CJK codepoints → `zh`; Spanish word frequency → `es`; else `en`). It runs in both engines from the same `rules.json["detect"]` config. There is no ML language detection.
- **Elder financial abuse** (`PaymentContext.elder`) adds a California SOC 342 bank action but intentionally does not alter the risk score. This is a fairness constraint — do not change it.
- **The 9-agent pipeline is fixed**: Intake → Signal → Context → Risk → Typology → Coach → Action → Trusted Circle → Case. The `trace` field in `Assessment` lists all nine in order; tests assert this. Adding or removing agents requires updating both engines and the trace assertions.
- **No server-side persistence** — the browser engine runs fully client-side. The Python engine is a CLI/library tool. There is no database, session store, or API server.
