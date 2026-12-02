<div align="center">

<img src="assets/favicon.svg" width="72" alt="PauseGuard logo">

# PauseGuard

### Stop the scam *before* the money moves.

**A multilingual, agentic AI "pause button" for California credit unions and community banks.**<br>
Nine cooperating AI agents read the message pushing a member to pay, in **English · Español · 中文**, and step in
with a clear verdict, a safety plan, a call to someone they trust, and an explainable case note for the bank.

[![tests](https://github.com/SHAZAN01/pauseguard/actions/workflows/ci.yml/badge.svg)](https://github.com/SHAZAN01/pauseguard/actions)
![IBM Granite](https://img.shields.io/badge/IBM%20Granite-4.1-8b7cff)
![IBM Bob](https://img.shields.io/badge/Built%20with-IBM%20Bob-c6f432)
![Languages](https://img.shields.io/badge/languages-EN%20%C2%B7%20ES%20%C2%B7%20%E4%B8%AD%E6%96%87%20%C2%B7%20%ED%95%9C%EA%B5%AD%EC%96%B4-c6f432)
![No build step](https://img.shields.io/badge/stack-vanilla%20JS%20%C2%B7%20Python-111)
![License](https://img.shields.io/badge/license-MIT-111)

**[🌐 Website](https://shazan01.github.io/pauseguard/)** ·
**[▶ Live phone demo](https://shazan01.github.io/pauseguard/demo.html)** ·
**[🛡️ Scam checker](https://shazan01.github.io/pauseguard/app.html)** ·
**[🏦 Bank console](https://shazan01.github.io/pauseguard/console.html)** ·
**[🎬 3-min video](#-video)**

<img src="docs/screenshots/1_landing.png" alt="PauseGuard landing page" width="100%">

</div>

---

## 👋 Start here

**PauseGuard is our project for the IBM SkillsBuild AI Experiential Learning Lab (CSU Dominguez Hills, Fall 2026).**
In one sentence: when a credit-union member is about to send money because someone pressured them, PauseGuard
pauses the payment, checks the message with nine AI agents, and tells them in their own language whether it's a
scam and what to do next.

**See it in 5 minutes**
1. 🎬 Watch the [3-minute video](#-video).
2. ▶ Open the [live phone demo](https://shazan01.github.io/pauseguard/demo.html), pick **Fake police · 中文**, and click **Auto-play**.
3. 🛡️ Paste any suspicious text into the [scam checker](https://shazan01.github.io/pauseguard/app.html) (try the 한국어 button).
4. 🔷 See how we used IBM Bob in [`bob_sessions/`](bob_sessions/) and the [Technology Statement](docs/TECHNOLOGY_STATEMENT.md).

| Deliverable | Link |
|---|---|
| 3-minute video | [Video section](#-video) |
| Problem & Solution Statement | [PDF](docs/PauseGuard_Problem_and_Solution_Statement.pdf) · [Markdown](docs/PROBLEM_AND_SOLUTION.md) |
| Technology Statement (IBM Bob) | [PDF](docs/PauseGuard_Technology_Statement.pdf) · [Markdown](docs/TECHNOLOGY_STATEMENT.md) |
| Working prototype | [shazan01.github.io/pauseguard](https://shazan01.github.io/pauseguard/) |
| IBM Bob session reports | [`bob_sessions/`](bob_sessions/) |

## 👥 Team (50/50)

| Shazan Ansar Mohammed · [@SHAZAN01](https://github.com/SHAZAN01) | Saina Zardosht |
|---|---|
| Agent engine and scam rules | Problem research and sources |
| IBM Bob sessions and IBM Granite integration | Scam scenarios and multilingual test messages |
| GitHub setup, automatic checks and website | Design direction, UX review and testing |
| Technology Statement | Problem & Solution Statement and video script |

**Together:** the idea, the California credit-union focus, planning the Bob tasks, reviewing Bob's work, and the video.

California State University, Dominguez Hills · Challenge: *Revolutionizing Banking & Financial Services*

---

## 📑 Contents
[Problem](#-the-problem) · [Solution](#-the-solution-in-30-seconds) · [Product tour](#-product-tour) · [How it works](#-how-it-works) ·
[IBM technology](#-ibm-technology-showcase) · [Usage examples](#-usage-examples) · [Results](#-results) · [Run it](#-run-it-yourself) ·
[Business model](#-business-model) · [Responsible AI](#-responsible-ai--privacy) · [Roadmap](#-roadmap) · [Docs](#-project-documents)

---

## 🚨 The problem

- Americans reported losing about **$16 billion** to fraud in 2025, the most ever recorded by the FTC, up from $3.5B in 2020.
- **California** reported the highest fraud losses of any state ($1.68B in the FTC's 2024 data).
- In imposter scams, the member **authorizes the payment themselves** after a fake "bank fraud team," "IRS agent,"
  "grandchild" or "consulate officer" talks them into it. **Bank fraud tools watch transactions, not the conversation.**
- **16.9 million Californians** speak a language other than English at home, and scammers target them in-language.
  The FBI found that 35% of "Chinese embassy" scam victims lived in California or New York.

> Sources are listed in [`data/sources.md`](data/sources.md).

## 💡 The solution in 30 seconds

<img src="docs/screenshots/5_demo.png" alt="Phone pause-screen demo" width="100%">

1. **The member is about to pay**: a large wire, a new payee, Zelle, gift cards or crypto.
2. **PauseGuard pauses and asks one question:** *"Is someone telling you to make this payment right now?"*
   The member pastes what the scammer said.
3. **Nine agents decide in seconds.** They return a verdict in the member's language, the exact risky words, a
   safety plan, and a one-tap "call me before I pay" message. The bank gets a redacted case note, a payment hold
   and **SOC 342 notes for members 65+** (California requires bank staff to report suspected elder financial abuse,
   Cal. WIC §15630.1).

## 🧭 Product tour

| Page | What you'll see | Try this |
|---|---|---|
| [**Website**](https://shazan01.github.io/pauseguard/) | Animated story, FTC trend chart, interactive architecture, "how a score of 88 is built", live results | Click any box in the architecture diagram |
| [**▶ Live phone demo**](https://shazan01.github.io/pauseguard/demo.html) | A credit-union app on a phone. PauseGuard interrupts a scam wire while the 9 agents run live beside it | Pick **Fake police · 中文**, then click **Auto-play** |
| [**Scam checker**](https://shazan01.github.io/pauseguard/app.html) | Paste any message and get a verdict, highlighted red flags, safety plan, trusted-contact message, case note and agent trace | Switch **EN / ES / 中文 / 한국어** |
| [**Bank console**](https://shazan01.github.io/pauseguard/console.html) | Fraud-ops queue, payment holds, 65+ SOC 342 notes, scam insights and detection quality | Filter **Members 65+**, open a case, then **SOC 342 notes** |

| Scam checker | Bank fraud-ops console |
|---|---|
| ![Scam checker](docs/screenshots/2_app_verdict.png) | ![Bank console](docs/screenshots/4_console.png) |

## ⚙️ How it works

```mermaid
flowchart LR
    M["💬 Message<br/>text · call · EN/ES/中文"] --> O
    P["💳 Payment<br/>method · amount · payee"] --> O
    O{{"Orchestrator<br/>plans + audits"}} --> A1
    subgraph Agents["9 cooperating agents"]
      A1[1 Intake] --> A2[2 Signal] --> A3[3 Context] --> A4[4 Risk] --> A5[5 Typology]
      A5 --> A6[6 Coach] --> A7[7 Action] --> A8[8 Trusted Circle] --> A9[9 Case]
    end
    G(["IBM Granite 4.1<br/>(optional)"]) -. extra red flags .-> A2
    G -. scam type hint .-> A5
    G -. plain-language coaching .-> A6
    A9 --> U["📱 Member<br/>verdict · safety plan · trusted message"]
    A9 --> B["🏦 Bank fraud team<br/>case note · hold · SOC 342"]
```

| # | Agent | Job | Uses IBM Granite |
|---|---|---|---|
| 1 | Intake | Cleans the input, detects English / Spanish / Chinese / Korean | |
| 2 | Signal | 15 multilingual red-flag rules, link analysis, negation handling ("we will **never** ask for your PIN") | ✅ adds flags from a fixed list |
| 3 | Transaction Context | Payment method, amount, new payee, who made first contact | |
| 4 | Risk | A 0–100 score with diminishing returns, plus **safety floors** for known scam scripts | |
| 5 | Typology | Matches 9 scam playbooks, including **consulate / overseas-police impostors** | ✅ hint when the rules are unsure |
| 6 | Coach | A calm explanation at a 6th-grade reading level, in the member's language | ✅ writes the explanation |
| 7 | Action | Safety plan, with damage control if a code or money was already shared | |
| 8 | Trusted Circle | Drafts "please call me before I pay" (High+ only) | |
| 9 | Case | Redacted case note, recommended bank action, and an elder-abuse flag | |

**Key design decision: one rulebook, two engines.** [`rules/rules.json`](rules/rules.json) holds every signal,
playbook, safety floor and translation. It drives a **JavaScript engine** that runs in the browser with no server,
and a **Python reference engine** used for tests, evaluation and bank deployments. A
[parity test](tests/test_parity.py) runs both engines on all 87 test messages and fails if any score, flag,
explanation or highlight differs.

**Guardrail: *AI can escalate, never de-escalate.*** Granite can add red flags and write explanations, but the
deterministic Risk Agent sets the minimum score. An explanation that contains links or phone numbers, or that calls
a High-risk message "safe" (in any language), is discarded.

## 🔷 IBM technology showcase

### IBM Bob: our development partner
We used **IBM Bob IDE** as our AI development partner. The session reports are in [`bob_sessions/`](bob_sessions/), and every file Bob wrote is in the Git history.

| Task | Bob mode | What Bob built | Evidence |
|---|---|---|---|
| Project context | `/init` | `AGENTS.md` plus `.bob/` mode rules: the rulebook, the 9 agents, the parity rule and the fairness rule | `bob_sessions/shazan_01_init.png` |
| Korean language pack | Plan → Code | 한국어 translations for every signal, playbook and action; Hangul detection in **both** engines; Korean UI; 6 Korean test messages; `tests/test_korean.py` | `bob_sessions/shazan_02_korean_pack.png` |

We planned both tasks together. Bob wrote a plan first, we reviewed it and approved every change, and all tests
pass, including the JS↔Python parity check.

The exact prompts we used are in [`docs/BOB_TASKS.md`](docs/BOB_TASKS.md).

### IBM Granite: reasoning inside the agents
- **Model:** IBM Granite 4.1 (3B), open source (Apache 2.0), run locally with Ollama. Messages never leave the user's computer.
- **Signal Agent:** Granite returns JSON (`{"flags": [...], "scam_type": "..."}`), and only ids from our fixed lists are accepted.
- **Coach Agent:** Granite writes the explanation in the member's language, using only facts the agents found.
- **IBM watsonx.ai:** the Python engine ([`pauseguard/llm.py`](pauseguard/llm.py)) supports Granite on watsonx.ai
  for bank deployments. Set `WATSONX_APIKEY` and `WATSONX_PROJECT_ID`.
- **watsonx Orchestrate:** on the roadmap. Each agent has typed inputs and outputs, ready to be exposed as an Orchestrate tool.

## 🧪 Usage examples

### 1. In the browser (no server, no build)
```js
import { loadEngine } from "./assets/js/engine.js";

const engine = await loadEngine("rules/rules.json");
const verdict = await engine.assess(
  "Abuela, soy yo. Estoy detenido y necesito $2,500 para la fianza. No le digas a nadie, mándalo por Zelle.",
  { method: "p2p", amount: 2500, new_payee: true, elder: true }
);
```
Real output (abridged):
```json
{
  "score": 82,
  "level": "Critical",
  "lang": "es",
  "playbook_name": "Estafa de emergencia familiar",
  "flags": ["Pide transferencia o pago instantáneo", "Le pide guardar el secreto", "Historia de emergencia familiar"],
  "first_action": "No pague, no responda, no haga clic",
  "bank": [
    "HOLD payment; outbound call to member on number of record; flag payee",
    "Member 65+: review for elder financial abuse report (Cal. WIC §15630.1, form SOC 342)"
  ]
}
```

### 2. In Python
```python
from pauseguard import Orchestrator, PaymentContext

verdict = Orchestrator().assess(
    "IRS final notice: pay today with Google Play gift cards or you will be arrested.",
    PaymentContext(method="gift_card", amount=2000),
)
print(verdict.score, verdict.level, verdict.playbook_name)   # 88 Critical Government impostor
print(verdict.trusted_message)
# Hi, it's me. I got a message asking me to send money. My bank's PauseGuard tool flagged it as CRITICAL risk
# (government impostor: asks for gift cards and threats or fear). Can you call me before I do anything? ...
```

### 3. The same scam in four languages
| Message | Language | Score | Verdict |
|---|---|---|---|
| "Move your savings to a safe account today. Don't tell anyone." | EN | 88 | 🔴 Critical · Bank impersonation |
| "Pague hoy con tarjetas de regalo o será arrestado." | ES | 88 | 🔴 Critical · Government impostor |
| "请把钱转到安全账户，不要告诉任何人。" | 中文 | 88 | 🔴 Critical · Bank impersonation |
| "주미 대한민국 영사관입니다. … 지금 바로 지정된 안전계좌로 송금하세요." | 한국어 | 88 | 🔴 Critical · Consulate / overseas police impostor |
| "Thanks for lunch! Just sent you $18 on Zelle." | EN | 0 | 🟢 Low · no scam pattern |

### 4. Measure accuracy from the command line
```bash
$ python3 -m pauseguard.evaluate
dev          n=51  scams caught (High+): 100%  any warning: 100%  precision: 100%  false alarms: 0%
holdout1     n=12  scams caught (High+): 100%  any warning: 100%  precision: 100%  false alarms: 0%
holdout2     n=12  scams caught (High+): 50%   any warning: 88%   precision: 100%  false alarms: 0%
multilingual n=12  scams caught (High+): 88%   any warning: 100%  precision: 100%  false alarms: 0%
```

## 📊 Results
| Dataset | Purpose | High/Critical | Any warning | False alarms |
|---|---|---|---|---|
| dev (51 · EN/ES/中文/한국어) | Used to build the rules | 100% | 100% | 0% |
| holdout1 (12 · EN) | First unseen test; its misses led to general rule fixes | 100% | 100% | 0% |
| **holdout2 (12 · EN)** | **Blind: written before those fixes** | **50%** | **88%** | **0%** |
| **multilingual (12 · ES/中文)** | **Blind: written before the ES/ZH rules** | **88%** | **100%** | **0%** |

The blind rows are the honest numbers (rules-only mode). IBM Granite review targets the remaining gap. All
messages are synthetic and written by our team.

## 🚀 Run it yourself
```bash
git clone https://github.com/SHAZAN01/pauseguard.git && cd pauseguard
python3 -m http.server 8000           # open http://localhost:8000
python3 -m pip install -r requirements.txt
python3 -m pytest -q                  # 41 Python tests incl. JS↔Python parity (needs Node.js)
node --test tests/engine.test.mjs     # browser-engine tests
```
**Turn on IBM Granite:** install [Ollama](https://ollama.com/download), run `ollama pull granite4.1:3b`, and reload
`app.html`. The pill turns violet: *IBM Granite connected*. If it doesn't connect, run
`launchctl setenv OLLAMA_ORIGINS "*"` and restart Ollama.

**Deploy:** the repo is a static site. GitHub Pages serves it from `main` / `(root)`, and CI runs every test on each push.

## 💼 Business model
| Plan | Price | For |
|---|---|---|
| Community | **Free** | Individuals, senior centers, libraries: the web checker in 4 languages |
| Credit Union | **$0.10 / member / month** (pilot) | Pause screen SDK, fraud console, SOC 342 flags, trend reports |
| Enterprise | Custom | Granite on IBM watsonx.ai or on-prem, core-banking integrations, SLA |

A 50,000-member credit union pays **$60,000/yr** and breaks even after about **60 stopped scams**
(at a $1,000 average loss). Full plan: [`docs/BUSINESS_MODEL.md`](docs/BUSINESS_MODEL.md).

## 🛡️ Responsible AI & privacy
- **Synthetic data only.** There's no client data, no personal information, and nothing from social media. "Harborline" is fictional.
- **Nothing stored.** The engine runs in the browser, and long numbers are redacted in case notes.
- **Fairness:** age adds a compliance flag but **never** changes the risk score.
- **Explainable:** every point of every score traces to a rule, a context factor or a safety floor.
- **Safe AI:** the model can only raise risk. Unsafe explanations are rejected, and the system falls back to rules mode if no model is available.

## 🗺️ Roadmap
- [x] 9-agent engine, safety floors, JS/Python parity
- [x] English, Spanish and Chinese, plus consulate-impostor playbook
- [x] Korean language pack (built with IBM Bob)
- [x] Phone pause-screen demo, scam checker, bank console
- [ ] Persian (Farsi) → Vietnamese and Tagalog
- [ ] Granite Vision: "share a screenshot to PauseGuard"
- [ ] Agents as IBM watsonx Orchestrate tools
- [ ] A pilot with a California credit union

## 📁 Project structure
```
index.html · demo.html · app.html · console.html   Website, phone demo, scam checker, bank console
assets/js/engine.js       Browser engine (9 agents)          assets/js/granite.js   IBM Granite (Ollama) client
assets/js/charts.js       Hand-built animated SVG figures    assets/css/styles.css  "Midnight Lime" design system
rules/rules.json          Multilingual rulebook (single source of truth)
pauseguard/               Python engine · watsonx.ai client · evaluation
tests/                    pytest + Node tests (parity, guardrails, multilingual)
data/                     4 labeled synthetic datasets + public sources
docs/                     Statements, video script, Bob prompts, business model
bob_sessions/             IBM Bob task session reports
```

## 📄 Project documents
[Problem & solution statement](docs/PROBLEM_AND_SOLUTION.md) · [Technology statement](docs/TECHNOLOGY_STATEMENT.md) ·
[Video script](docs/VIDEO_SCRIPT.md) · [IBM Bob tasks](docs/BOB_TASKS.md) · [Business model](docs/BUSINESS_MODEL.md) ·
[Submission checklist](docs/SUBMISSION_CHECKLIST.md)

## 🎬 Video
**3-minute demo:** _add your YouTube link here_

## 🙏 Acknowledgments
IBM SkillsBuild AI Experiential Learning Lab mentors and coaches · Dr. Bin Tang, CSU Dominguez Hills · the IBM Granite and IBM Bob teams.

---

<div align="center">

**Designed and built by Shazan Ansar Mohammed & Saina Zardosht** · MIT License<br>
<sub>Student proof of concept, not financial advice. If you think you've been scammed, call the number on the back of your card and report it at ReportFraud.ftc.gov.</sub>

</div>
