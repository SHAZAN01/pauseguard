# PauseGuard: Technology Statement

## IBM Bob (core development partner)
Both team members used **IBM Bob IDE** with the lab-provisioned `ibm-skillsbuild-ell` account. A session-summary
screenshot for every task is in `bob_sessions/`.

1. **Project context (`/init`).** Bob analyzed the repo and generated `AGENTS.md`, which describes the shared
   rulebook, the nine agents, the parity rule and the guardrails.
2. **Feature development (Plan → Code): Korean language pack.** Bob planned 한국어 support (one of California's
   largest languages, and supported by Granite), then added Korean red-flag patterns and translations to
   `rules/rules.json`, detection in both engines, UI strings and tests. We reviewed every diff in the approval
   workflow and accepted only once the parity test passed.
3. **Test generation.** Bob wrote `tests/test_bob_edge_cases.py` (empty and very long messages, negations in three
   languages, amount thresholds, every payment method).
4. **Code review.** Bob's Review workflow checked `app.js` and `console.js` for accessibility, performance and
   correctness. We applied the fixes we agreed with.
5. **Architecture documentation.** In Ask mode, Bob explained the system. In Code mode, it wrote
   `docs/ARCHITECTURE.md` with Mermaid diagrams.
6. **Team Git workflow.** Bob generated commit messages and opened the pull request from Saina's branch, which
   Shazan reviewed and merged.

## IBM Granite (reasoning inside the agents)
PauseGuard uses **IBM Granite 4.1 (3B)**, an open-source Apache-2.0 model, running locally through **Ollama**. The
website calls Granite from the browser, so messages never leave the user's computer. The Python engine (`pauseguard/llm.py`) also supports **IBM watsonx.ai**
(IAM API key → watsonx.ai chat endpoint) for bank deployments.
- **Signal Agent:** Granite returns JSON with extra red flags and a scam type, chosen only from our fixed lists.
- **Coach Agent:** Granite writes a calm explanation in the member's language, using only facts the agents found.

**Guardrails:** Granite can only *raise* risk. An explanation is replaced with a safe template if it contains links
or phone numbers, or calls a High-risk message "safe." With no model connected, every agent still runs in rules
mode, so the public site always works. Tests use a fake "misbehaving" model to prove the guardrails hold.

## watsonx Orchestrate
Not used. The team IBM Cloud account is only issued to teams registered on the lab's My Team page, and the platform
did not let our team register. Each agent has typed inputs and outputs, so each could be exposed as an Orchestrate tool later.

## Architecture and other technology
- **One rulebook, two engines.** `rules/rules.json` (signals, playbooks, safety floors, translations) drives a
  JavaScript engine that runs in the browser and a Python reference engine. A **parity test** runs both on all
  81 test messages and fails if any score, flag, explanation or highlight differs.
- **Website:** vanilla JavaScript modules with no build step (flow-field hero, metaball risk orb, glassmorphism),
  hosted free on **GitHub Pages**.
- **Quality:** pytest, Node tests and GitHub Actions CI, plus four labeled synthetic datasets (two blind).
- **Privacy:** synthetic data only, long numbers redacted, and nothing stored or sent to a server.
