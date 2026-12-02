# IBM Bob tasks: exact prompts (do these in Bob IDE)

Each task gives you **real Bob work + one screenshot** for `bob_sessions/`. Do them in order.
Before you start, in Bob IDE go to **Settings → General** and make sure the team is **ibm-skillsbuild-ell**.
After each task, take the screenshot: **Tasks → open the task → click the task header → screenshot the
consumption summary**. Save it with the file name shown.

> Rule: always review Bob's diff before approving, then run `python -m pytest -q`. If tests fail, tell Bob:
> "Tests failed with this output: <paste>. Fix it without weakening existing tests."

---

## Shazan (do these on `main` first)

### B1. Project context. Save as `bob_sessions/shazan_01_init.png`
Type in Bob chat:
```
/init
```
Approve the creation of `AGENTS.md`.

### B2. Spanish language feature. Save as `bob_sessions/shazan_02_spanish_feature.png`
Switch to **Plan** mode, paste the prompt, review the plan, then let Bob switch to **Code** mode to build it:
```
Add Spanish language support to PauseGuard. Show me a plan first.
Requirements:
1. In app.py add a sidebar radio "Language / Idioma" with options English and Español, stored in st.session_state["lang"] ("en" or "es"). Translate the main UI labels (button, section headers, captions) for Spanish.
2. Add an optional parameter lang="en" to Orchestrator.assess(text, ctx, lang) and pass it to CoachAgent, ActionAgent and GuardianAgent. English stays the default so all existing tests still pass unchanged.
3. Create pauseguard/i18n.py with the Spanish text for: coach intro lines, "Safest next step", every playbook's what_it_is and verify text, every action-plan title and detail, and the trusted-circle message.
4. When IBM Granite is connected, instruct it to answer in Spanish when lang="es".
5. In pauseguard/signals.py add Spanish patterns to existing signals: "tarjeta(s) de regalo" (gift_card), "urgente" and "inmediatamente" (urgency), "código de verificación" and "contraseña" (credentials), "no le diga(s) a nadie" (secrecy), "cuenta segura" (safe_account).
6. Add tests in tests/test_spanish.py: a Spanish gift-card scam is High or Critical, and the Spanish explanation and action plan are returned when lang="es".
Run python -m pytest -q and make sure every test passes.
```

### B3. Architecture docs. Save as `bob_sessions/shazan_03_architecture_docs.png`
**Ask** mode first, then let Bob save the file in **Code** mode:
```
Analyze @pauseguard/agents.py, @pauseguard/llm.py and @app.py. Create docs/ARCHITECTURE.md with:
1) a Mermaid flowchart of the Orchestrator and its 9 agents,
2) a Mermaid sequence diagram of one "Pause & Check" request, including the optional IBM Granite calls and the fallback to rules mode,
3) a table listing each agent's input, output and whether it can use Granite,
4) a short "Guardrails" section explaining why Granite can only raise risk.
```

Then commit and push: `git add . && git commit -m "Add Spanish support and architecture docs (built with IBM Bob)" && git push`

---

## Saina (work on her own branch)
```
git checkout -b saina/bob-tests-review
```

### S1. Edge-case tests. Save as `bob_sessions/saina_01_edge_case_tests.png`
**Code** mode:
```
Read @pauseguard/signals.py and @pauseguard/agents.py. Create tests/test_bob_edge_cases.py with pytest tests for:
empty and whitespace-only messages; a 5,000-character message; an ALL-CAPS scam message; a message with three links;
a real bank alert that says "we will never ask for your code"; amounts exactly at $999, $1,000 and $5,000;
and every key in PAYMENT_METHODS. Use GraniteClient(force_offline=True). Do not change app code.
Run python -m pytest -q. If a test fails because of a wrong assumption, fix the test.
If a test reveals a real bug, explain it to me before changing any app code.
```

### S2. Code review. Save as `bob_sessions/saina_02_code_review.png`
Use Bob's **Review** workflow (or Code mode with this prompt):
```
Review @pauseguard/signals.py and @pauseguard/agents.py for correctness, performance and readability.
In particular, check whether regex patterns are recompiled on every call and whether that should be cached.
List the findings by severity first. Then apply only the changes I approve, and run python -m pytest -q.
```

### S3. Commit and pull request. Save as `bob_sessions/saina_03_commit_pr.png`
```
Stage my changes, generate a conventional commit message, push the branch saina/bob-tests-review,
and open a pull request into main with a clear description of the new tests and review fixes.
```
Shazan then opens the PR on GitHub → **Merge pull request**.

---

## Final step (either person)
Put all 6 screenshots in `bob_sessions/`, then commit and push:
```
git pull
git add bob_sessions
git commit -m "Add IBM Bob task session reports"
git push
```
**If you skipped any task, delete its line from `bob_sessions/README.md` and its item from
`docs/TECHNOLOGY_STATEMENT.md`.** The statement must only describe what Bob really did.
