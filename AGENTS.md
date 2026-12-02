# AGENTS.md

This file provides guidance to agents when working with code in this repository.

## Stack
- **Python** (`pauseguard/`) — the reference engine: `pytest` for tests
- **JavaScript** (`assets/js/engine.js`) — a browser-side port of the same pipeline
- Both engines are driven by the **single shared rulebook** `rules/rules.json`; they must always agree

## Commands
```bash
# Python tests (run from project root — conftest.py adds root to sys.path)
python -m pytest -q                       # all tests
python -m pytest tests/test_pauseguard.py # single file
python -m pytest -k test_gift_card_detected  # single test

# JS/browser-engine tests
node --test tests/engine.test.mjs         # or: npm test

# Parity (proves JS and Python engines agree on all datasets)
python -m pytest tests/test_parity.py    # or: node scripts/parity.mjs

# Evaluate quality metrics across all labeled datasets
python -m pauseguard.evaluate

# Dev server
npm start   # python3 -m http.server 8000
```

## Critical Architecture Constraints

- **Granite can only escalate, never downplay.** The LLM is a co-pilot: rule-based agents run first, Granite flags are merged in with half-weight (`max(5, weight // 2)`), but the final score can only go up. Granite-added flags have `source="granite"`. See [`CoachAgent.run()`](pauseguard/agents.py:228) for the guardrails.
- **`_js_round()`** in [`agents.py`](pauseguard/agents.py:98) must be used instead of Python's `round()` for scores — Python uses banker's rounding; JS uses round-half-up. Without this, the parity test fails.
- **Regex flags**: Python compiles patterns with `re.IGNORECASE | re.DOTALL | re.ASCII`; the JS engine uses `"gis"` without the `u` flag. This is intentional — `\b`/`\w` behave the same ASCII-only way in both. Do not add `re.UNICODE` to Python patterns.
- **All rules (signals, floors, context weights, typology thresholds, text strings) live in `rules/rules.json`.** Both engines read the same file. Changing a rule in code without updating the JSON (or vice versa) will break `test_parity.py`.

## Key Non-Obvious Patterns

- **Offline mode is the default for tests.** Use `GraniteClient(force_offline=True)` or set `PAUSEGUARD_OFFLINE=1`. Do not write tests that call a real LLM.
- **`FakeGranite` pattern**: both `tests/test_guardrails.py` and `tests/engine.test.mjs` define a local stub class (not a shared fixture) with `available=True`, `chat_json()`, and `chat()`. Follow this pattern for any new guardrail test.
- **`tr(obj, lang)`** in [`rules.py`](pauseguard/rules.py:37) handles all multilingual text: `{"en": ..., "es": ..., "zh": ...}` dicts. Never hardcode English strings from rules; always use `tr()`.
- **Negation detection** in [`signals.py`](pauseguard/signals.py:23) looks 60 chars before a match. When adding a new negatable signal, set `"negatable": true` in `rules.json` — the regex list is never enough on its own.
- **`redact()`** must be called on any text that goes into `case_note["message_excerpt_redacted"]`. It strips runs of 7+ digits (card numbers, phone numbers). Tests assert no raw account/card numbers appear in case notes.
- **`assess()` accepts an explicit `lang` parameter** (one of `"en"`, `"es"`, `"zh"`) that overrides auto-detection. Auto-detection logic is in [`detect_language()`](pauseguard/agents.py:89), not in `rules.json`.
- **`rules()` and `compiled()` are `@lru_cache`**. The JSON file is read once per process. If you mutate the return value in a test, subsequent tests will see the mutation. Use copies or write tests that only observe outputs.
- **Elder financial abuse flag** (`PaymentContext(elder=True)`) adds a California SOC 342 bank action to `case_note["recommended_bank_actions"]` but intentionally does NOT change the risk score (fairness constraint). Tests assert this.

## Code Style
- All Python modules use `from __future__ import annotations` at the top
- Type annotations throughout; prefer `List[...]`, `Dict[...]`, `Optional[...]` from `typing` (not bare generics)
- `@dataclass` for data-carrying types (`Hit`, `Assessment`, `PaymentContext`, `TraceStep`)
- Relative imports within the `pauseguard` package (e.g. `from .rules import tr`)
- JS files use ES modules (`export function`, `import { ... } from`); no bundler — the HTML pages load scripts directly

## Dataset Labels
Message datasets in `data/` use `"label": "scam"` or `"label": "legit"`. The parity test matches by `m["id"]`. Quality regression thresholds live in `test_pauseguard.py::test_dev_set_quality` and `test_blind_holdout_no_false_alarms` — do not lower them.
