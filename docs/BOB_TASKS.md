# IBM Bob task log: the exact prompts we used

These are the prompts we ran in IBM Bob IDE (free trial, 40 Bobcoins). Session screenshots are in
`bob_sessions/`. For every task we reviewed Bob's plan and each diff before approving, then ran the tests.

---

## Tasks delivered

### B1. Project context. Screenshot: `bob_sessions/shazan_01_init.png`
```
/init
```
Bob explored the repo and wrote `AGENTS.md` plus `.bob/rules-agent`, `.bob/rules-ask` and `.bob/rules-plan`.

### B2. Korean language pack. Screenshot: `bob_sessions/shazan_02_korean_pack.png`
Bob wrote a plan first. We reviewed it, replied "Looks good, go ahead", and Bob built it in Code mode:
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

Result: 40 Python tests passed. With Node.js installed, the JS↔Python parity test also passes (41 total).

## Attempted: Persian (Farsi) pack
We asked Bob to add Farsi (`fa`) following the Korean pattern, with right-to-left layout. The trial's Bobcoins ran
out while Bob was planning, and no files changed. Farsi is the next item on our roadmap.

## Lesson learned
A large multi-file feature (Korean) used most of the trial budget. Next time we would split work into smaller
prompts (for example: translations first, then detection, then tests) to get more done per coin.
