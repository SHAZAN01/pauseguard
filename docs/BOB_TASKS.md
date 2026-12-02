# IBM Bob tasks: exact prompts (do these in Bob IDE)

Each task gives you **real Bob work + one screenshot** for `bob_sessions/`.
Before you start, in Bob IDE open **Settings → General** and make sure the team is **ibm-skillsbuild-ell**.
After each task, take the screenshot: **Tasks → open the task → click the task header → screenshot the
consumption summary**, then save it with the file name shown.

> **Rule for every task:** review Bob's diff before approving, then run
> `python3 -m pytest -q` (and `node --test tests/engine.test.mjs` if you have Node).
> If tests fail, tell Bob: "Tests failed with this output: <paste>. Fix it without weakening existing tests."

---

## Shazan (on `main`)

### B1. Project context. Save as `bob_sessions/shazan_01_init.png`
```
/init
```
Approve the creation of `AGENTS.md`. Commit: `git add . && git commit -m "Add AGENTS.md project context (IBM Bob /init)" && git push`

### B2. Korean language pack. Save as `bob_sessions/shazan_02_korean_pack.png`
Switch to **Plan** mode, paste this prompt, review the plan, then let Bob switch to **Code** mode:
```
Add Korean (한국어, code "ko") as a fourth language to PauseGuard. Show me a plan first.
Read @AGENTS.md, @rules/rules.json, @assets/js/engine.js, @pauseguard/agents.py, @assets/js/app.js and @app.html.
Requirements:
1. rules/rules.json: add a "ko" translation next to every "en"/"es"/"zh" text (signal labels and "why",
   playbook names/what_it_is/verify, link texts, context notes, shared options, levels, coach texts, actions,
   trusted message, ask, joiner, granite_lang = "Korean"). Add "ko" to "languages".
2. Add Korean red-flag patterns to the existing signals, written WITHOUT \b (like the Chinese ones), e.g.
   urgency: 즉시, 긴급, 지금 바로; threat: 체포, 영장, 동결, 법적 조치; gift_card: 기프트 카드, 상품권;
   crypto: 비트코인, 암호화폐, 코인; credentials: 인증번호, 비밀번호, 보안카드; safe_account: 안전계좌;
   secrecy: 비밀로, 아무에게도 말하지; family_emergency: 할머니, 할아버지, 사고, 보석금; impersonation:
   검찰, 경찰청, 금융감독원, 영사관, 대사관. Add Korean negation words (절대, 요구하지 않습니다) to "negation".
3. Language detection in BOTH engines: Hangul text ([가-힯]) → "ko". Add "detect.hangul" to rules.json
   and check it before the Chinese check. Add "ko" to LANGS in engine.js and agents.py.
4. app.js: add a full "ko" entry to the UI dictionary and a "한국어" button in app.html's language switch.
5. Add 4 Korean scam messages and 2 real (legit) Korean messages to data/sample_messages.json with "lang": "ko",
   and add tests in tests/test_korean.py (scam → High or Critical; legit → Low; explanation is in Korean).
6. Run python3 -m pytest -q. tests/test_parity.py MUST pass: the JS and Python engines must stay identical.
```

> If your Bobcoins run low, ask Bob to do steps 1, 3 and 6 first (translations, detection, tests). That is
> still a complete, real feature.

### B3. Architecture docs. Save as `bob_sessions/shazan_03_architecture_docs.png`
**Ask** mode first, then let Bob save the file in **Code** mode:
```
Analyze @rules/rules.json, @assets/js/engine.js, @pauseguard/agents.py and @assets/js/app.js.
Create docs/ARCHITECTURE.md with:
1) a Mermaid flowchart: browser → engine.js → 9 agents → result UI, plus the Python engine and the parity test;
2) a Mermaid sequence diagram of one "Pause & Check" request including the optional IBM Granite calls and the
   fallback to rules mode;
3) a table of each agent's input, output and whether it can use Granite;
4) a short "Guardrails" section explaining why Granite can only raise risk.
```
Commit and push: `git add . && git commit -m "Korean language pack and architecture docs (built with IBM Bob)" && git push`

---

## Saina (on her own branch)
```
git checkout -b saina/bob-tests-review
```

### S1. Edge-case tests. Save as `bob_sessions/saina_01_edge_case_tests.png`
**Code** mode:
```
Read @pauseguard/agents.py, @pauseguard/signals.py and @rules/rules.json. Create tests/test_bob_edge_cases.py
(pytest) covering: empty and whitespace-only messages; a 5,000-character message; an ALL-CAPS English scam;
a message with three links; real bank alerts that say "we will never ask for your code" in English, Spanish and
Chinese (must be Low); amounts exactly at $999, $1,000, $4,999 and $5,000; every key in rules context methods;
and that age (elder=True) never changes the score. Use GraniteClient(force_offline=True). Do not change app code.
Run python3 -m pytest -q. If a test fails because of a wrong assumption, fix the test. If it reveals a real bug,
explain it to me before changing any app code.
```

### S2. Code review. Save as `bob_sessions/saina_02_code_review.png`
Use Bob's **Review** workflow (or Code mode with this prompt):
```
Review @assets/js/app.js, @assets/js/console.js and @assets/css/styles.css for accessibility (keyboard,
screen readers, color contrast), performance (the metaball orb and flow-field animations) and correctness.
List findings by severity first. Then apply only the changes I approve, and run python3 -m pytest -q.
```

### S3. Commit and pull request. Save as `bob_sessions/saina_03_commit_pr.png`
```
Stage my changes, generate a conventional commit message, push the branch saina/bob-tests-review,
and open a pull request into main with a clear description of the new tests and review fixes.
```
Then Shazan opens the PR on GitHub → **Merge pull request**.

---

## Final step (either person)
Put all 6 screenshots in `bob_sessions/`, then:
```
git pull
git add bob_sessions
git commit -m "Add IBM Bob task session reports"
git push
```
**If you skipped a task, delete its line from `bob_sessions/README.md` and its item from
`docs/TECHNOLOGY_STATEMENT.md`.** The statement must describe only what Bob really did.
