# Project Coding Rules (Non-Obvious Only)

- **Never use `round()` for risk scores** — use `_js_round()` from `pauseguard/agents.py`. Python's `round()` uses banker's rounding; the JS engine uses round-half-up. The parity test will catch the difference.
- **All rule thresholds and text are in `rules/rules.json`** — both engines read it. Hardcoding numbers or strings that belong in the JSON will break `test_parity.py`.
- **Granite flags are merged at half-weight** (`max(5, weight // 2)`). New signal integrations must follow this pattern to prevent the LLM from dominating deterministic scores.
- **`rules()` is `@lru_cache(maxsize=1)`** — the JSON is read once. Never mutate the dict in tests; use a copy or test only through `assess()`.
- **Regex patterns must work identically in Python (`re.ASCII`) and JS (no `u` flag)**. Test any new pattern in both engines before merging.
- **`tr(obj, lang)` falls back to `"en"`** when the requested language is missing. All new user-facing strings added to `rules.json` must have `"en"`, `"es"`, and `"zh"` keys.
- **Tests use `GraniteClient(force_offline=True)` or `FakeGranite`** — never call a real LLM in tests. The `FakeGranite` stub is defined locally in each test file, not in a shared fixture.
- **`conftest.py` only makes the repo root importable** — it contains no fixtures. Module-scoped `orch` fixtures are defined per-test-file.
- **`from pauseguard import Orchestrator, GraniteClient, PaymentContext, Assessment`** — these are the only public exports (see `__init__.py`).
