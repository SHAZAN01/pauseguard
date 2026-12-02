# PauseGuard: Technology Statement

## IBM Bob (development partner)
We used **IBM Bob IDE** on the IBM Bob free trial (40 Bobcoins), run from Shazan's account. Each task's session
screenshot is in `bob_sessions/`, and the files Bob wrote are in the Git history.

1. **Project context (`/init`).** Bob explored the repo and generated `AGENTS.md`, plus mode rules in `.bob/`
   for Code, Ask and Plan. They document the rulebook, the nine agents, the JS/Python parity rule and the
   rule that age must never change a score.
2. **Feature development (Plan → Code): Korean language pack.** Bob first wrote a plan, which we reviewed and
   approved. It then added 한국어, the fourth language and one of California's largest immigrant languages:
   - Korean translations for all 15 signals, 11 playbooks, actions and context notes in `rules/rules.json`;
   - Korean red-flag patterns and negation;
   - Hangul detection in **both** engines;
   - a Korean UI and a 한국어 button;
   - six Korean test messages and `tests/test_korean.py`.
   We approved each diff, and all tests pass, including the JS↔Python parity test.
3. **Budget lesson.** We started a Persian (Farsi) pack, but the trial's Bobcoins ran out during planning, before
   Bob changed any file. Farsi stays on our roadmap. Lesson: smaller prompts cost fewer coins.

## IBM Granite (reasoning inside the agents)
PauseGuard uses **IBM Granite 4.1 (3B)**, an open-source Apache-2.0 model, running locally through **Ollama**. The
website calls Granite from the browser, so messages never leave the user's computer. The Python engine (`pauseguard/llm.py`) also supports **IBM watsonx.ai**
for bank deployments.
- **Signal Agent:** Granite returns JSON with extra red flags and a scam type, chosen only from our fixed lists.
- **Coach Agent:** Granite writes a calm explanation in the member's language, using only facts the agents found.

**Guardrails:** Granite can only *raise* risk. An explanation is replaced with a safe template if it contains links
or phone numbers, or calls a High-risk message "safe." With no model connected, every agent still runs in rules
mode, so the public site always works. Tests use a fake "misbehaving" model to prove the guardrails hold.

## watsonx Orchestrate
Not used. Our team could not register for the lab's IBM Cloud account. Each agent has typed inputs and outputs, so each could be exposed as an Orchestrate tool later.

## Architecture and other technology
- **One rulebook, two engines.** `rules/rules.json` (signals, playbooks, safety floors, translations) drives a
  JavaScript engine that runs in the browser and a Python reference engine. A **parity test** runs both on all
  87 test messages and fails if any score, flag, explanation or highlight differs.
- **Website:** an interactive phone "pause screen" demo, scam checker, bank console and SVG figures, all in vanilla
  JavaScript with no build step, hosted free on **GitHub Pages**.
- **Quality:** pytest, Node tests and GitHub Actions CI, plus four labeled synthetic datasets (two blind).
- **Privacy:** synthetic data only, long numbers redacted, and nothing stored or sent to a server.
