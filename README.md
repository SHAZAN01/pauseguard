# 🛑 PauseGuard: Agentic AI Scam Interceptor for Banking

**Pause. Check. Protect.** PauseGuard steps in *before* a customer sends money to a scammer.

**Live demo:** https://YOUR-APP-NAME.streamlit.app  ·  **Video (3 min):** https://YOUR-VIDEO-LINK
**IBM SkillsBuild AI Experiential Learning Lab, Fall 2026** · Challenge: *Revolutionizing Banking & Financial Services*
**Team:** Shazan Ansar Mohammed (Team Lead & Technical Lead) · Saina Zardosht (Research Lead, Solution Designer & Communications Lead)

![Verdict](docs/screenshots/1_verdict.png)

## The problem
Americans reported losing a record **$15.9B** to fraud in 2025 (FTC). In most of these scams, the **customer
authorizes the payment themselves** after a fake "bank fraud team," "IRS agent" or "grandchild" has manipulated
them. Bank fraud systems are built to catch unauthorized transactions and never see the conversation that caused
the payment.

## What PauseGuard does
The customer pastes the suspicious text, email, chat or call script (plus optional payment details) and presses
**Pause & Check**. An orchestrator runs **nine agents**:

| Agent | Job | Uses IBM Granite |
|---|---|---|
| Intake | Cleans the input and counts links | |
| Signal | 15 explainable red-flag rules + link analysis | ✓ adds flags from a fixed list |
| Transaction Context | Payment method, amount, new payee, who made first contact | |
| Risk | 0–100 score plus **safety floors** for known scam scripts | |
| Typology | Matches 8 scam playbooks | ✓ hint when the rules are unsure |
| Coach | Plain-language explanation | ✓ writes the explanation |
| Action | Safety plan, with damage control if a code or money was already shared | |
| Trusted Circle | Drafts a "please call me before I pay" message (High+ risk) | |
| Case | Redacted case note + recommended bank action | |

**Guardrail:** *AI can escalate, never de-escalate.* Granite can add red flags, but it can never lower the
deterministic minimum score. An explanation that includes links or phone numbers, or that calls a High-risk
message "safe," is rejected.

| Safety plan & trusted contact | Bank fraud-ops view |
|---|---|
| ![Plan](docs/screenshots/2_safety_plan.png) | ![Bank](docs/screenshots/4_bank_view.png) |

## Results (rules-only mode, synthetic data)
| Dataset | Purpose | Scams rated High/Critical | Scams with any warning | False alarms |
|---|---|---|---|---|
| dev (32) | Used to build the rules | 100% | 100% | 0% |
| holdout1 (12) | First unseen test; its misses led to new rules | 100% | 100% | 0% |
| **holdout2 (12)** | **Written before those fixes and never tuned on** | **50%** | **88%** | **0%** |

Run it yourself: `python -m pauseguard.evaluate`. Holdout2 is the honest number, and Granite review targets its gap.

## Run it locally (Mac)
```bash
python3 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
python -m pytest -q          # all tests should pass
streamlit run app.py         # opens http://localhost:8501
```

### Connect IBM Granite (optional, recommended for the demo)
```bash
# Install Ollama from https://ollama.com/download (or: brew install ollama), open it, then:
ollama pull granite4.1:3b
streamlit run app.py         # the sidebar now shows "IBM Granite via Ollama"
```
For **IBM watsonx.ai** instead, set `WATSONX_APIKEY` and `WATSONX_PROJECT_ID` (see `.streamlit/secrets.toml.example`).
With no model connected, the app runs in **rules mode**, and every agent still works.

## How we used IBM Bob
IBM Bob IDE was our development partner for project context (`/init` → `AGENTS.md`), the English/Spanish feature
(Plan → Code), edge-case test generation, code review, architecture docs and our Git/PR workflow. Details are in
[`docs/TECHNOLOGY_STATEMENT.md`](docs/TECHNOLOGY_STATEMENT.md), and the session reports are in [`bob_sessions/`](bob_sessions/).

## Project structure
```
app.py                     Streamlit web app (3 tabs: Check, Bank fraud-ops, How it works)
pauseguard/agents.py       Orchestrator + 9 agents
pauseguard/signals.py      Red-flag rules, link analysis, negation handling
pauseguard/playbooks.py    8 scam playbooks + official reporting resources
pauseguard/llm.py          IBM Granite client (Ollama / watsonx.ai / offline)
pauseguard/evaluate.py     Accuracy on labeled synthetic datasets
data/                      Synthetic datasets + public sources list
tests/                     pytest suite, including Granite guardrail tests
docs/                      Statements, video script, Bob task prompts, checklist
bob_sessions/              IBM Bob task session screenshots
```

## Data and privacy
All messages are **synthetic** and written by our team: no client data, no personal information, nothing from
social media. "Harborline Bank" is fictional. Public sources are listed in [`data/sources.md`](data/sources.md).
Long numbers are redacted before anything is logged, and no data is stored.

*PauseGuard is a student proof of concept, not financial advice. If you think you've been scammed, call the number
on the back of your card and report the scam at ReportFraud.ftc.gov.*

License: MIT
