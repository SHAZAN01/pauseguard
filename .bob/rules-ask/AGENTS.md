# Project Documentation Rules (Non-Obvious Only)

- **`assets/js/engine.js` is NOT a wrapper around the Python code** — it is a full independent re-implementation of the same 9-agent pipeline that runs entirely in the browser with no server. The Python `pauseguard/` package is the reference, but both are authoritative.
- **`rules/rules.json` is the single source of truth for signals, scoring, typologies, and all UI strings.** Neither the Python nor the JS code contains rule logic outside of this file.
- **The parity test (`tests/test_parity.py`) is the contract between the two engines.** If a behavior exists in one engine but not the other, the parity test will fail and both must be updated together.
- **`data/` contains four synthetic datasets.** `sample_messages.json` was used to build the rules (not a held-out test). `holdout2_messages.json` was written before the rule fixes and is the honest blind test. `holdout_ml_messages.json` is for Spanish/Chinese only.
- **Quality regression thresholds are encoded in tests** (`test_dev_set_quality`, `test_blind_holdout_no_false_alarms`) — they are not documented separately.
- **`app.html`, `demo.html`, `console.html`** are separate standalone pages (not a SPA), each loading different subsets of `assets/js/`.
- **`bob_sessions/`** stores Bob AI assistant conversation history — not application data.
