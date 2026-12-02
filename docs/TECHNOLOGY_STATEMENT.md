# PauseGuard: Technology Statement

## IBM Bob (core development partner)
Both team members used **IBM Bob IDE** with the lab-provisioned `ibm-skillsbuild-ell` account. Session-summary
screenshots for every task are in `bob_sessions/`.

1. **Project context (`/init`).** Bob analyzed the codebase and generated `AGENTS.md`, which describes the
   orchestrator, the nine agents and the guardrails. This kept Bob consistent across sessions and modes.
2. **Feature development (Plan → Code).** We used Plan mode to design **English/Spanish support** and Code mode to
   build it across `agents.py`, a new `i18n.py`, `signals.py` (Spanish red-flag phrases) and `app.py`. We reviewed
   each diff in Bob's approval workflow and ran the tests before accepting.
3. **Test generation.** Bob wrote `tests/test_bob_edge_cases.py`, covering empty and very long messages, multiple
   links, negated phrases, amount thresholds and every payment method.
4. **Code review.** Bob's Review workflow checked `signals.py` and `agents.py` for correctness, performance and
   readability. We applied the fixes we agreed with and re-ran the tests.
5. **Architecture documentation.** In Ask mode, Bob explained the agent flow. In Code mode, it wrote
   `docs/ARCHITECTURE.md` with Mermaid flowchart and sequence diagrams.
6. **Team Git workflow.** Bob generated commit messages and opened the pull request from Saina's branch, which
   Shazan reviewed and merged.

## IBM Granite (reasoning inside the agents)
PauseGuard runs **IBM Granite 4.1 (3B)**, an open-source Apache-2.0 model, locally through Ollama.
`pauseguard/llm.py` also includes an optional **IBM watsonx.ai** connector (IAM API key → chat endpoint).
- **Signal Agent:** Granite returns JSON with extra red flags and a scam type, chosen only from our fixed lists.
  Any other answer is discarded.
- **Coach Agent:** Granite writes a calm explanation at about a 6th-grade reading level, using only the facts the
  other agents found.

**Guardrails:** Granite can only *raise* risk. An explanation is replaced with a safe template if it contains links
or phone numbers, or calls a High-risk message "safe." With no model connected, the app switches to rules mode, so
the public demo always works. Six unit tests use a fake "misbehaving" model to prove these guardrails hold.

## watsonx Orchestrate
Not used. The team IBM Cloud account is only issued to teams registered on the lab's My Team page, and the platform
did not let our team register. Each agent has typed inputs and outputs, so it could later be exposed as an
Orchestrate tool.

## Other technology
- **Python 3.12:** an orchestrator and nine agent classes that log a traceable step for every decision
- **Streamlit:** the web app, hosted free on **Streamlit Community Cloud** (our public prototype)
- **pytest:** 23 core tests plus Bob's edge-case tests, and three labeled synthetic datasets with a blind holdout
- **Privacy:** synthetic data only, long numbers redacted before logging, and nothing stored
