# 🛑 PauseGuard: stop the scam *before* the money moves

**A multilingual, agentic AI "pause button" for California credit unions and community banks.**
Built with **IBM Granite** and **IBM Bob** · English · Español · 中文

[![tests](https://github.com/SHAZAN01/pauseguard/actions/workflows/ci.yml/badge.svg)](https://github.com/SHAZAN01/pauseguard/actions)

**🌐 Live website:** https://shazan01.github.io/pauseguard/ · **🎬 Video (3 min):** _add your YouTube link_
**Pages:** [Landing](https://shazan01.github.io/pauseguard/) · [▶ Live phone demo](https://shazan01.github.io/pauseguard/demo.html) · [Scam checker](https://shazan01.github.io/pauseguard/app.html) · [Bank console](https://shazan01.github.io/pauseguard/console.html)

**Team:** Shazan Ansar Mohammed (Team Lead & Technical Lead) · Saina Zardosht (Research Lead, Solution Designer &
Communications Lead), California State University, Dominguez Hills
**Program:** IBM SkillsBuild AI Experiential Learning Lab, Fall 2026 · Challenge: *Revolutionizing Banking & Financial Services*

![Landing page](docs/screenshots/1_landing.png)

## The problem
Americans reported losing about **$16B** to fraud in 2025 (FTC), and California reported the highest losses of any
state. In imposter scams the member **authorizes the payment themselves** after a fake "bank fraud team," "IRS
agent," "grandchild" or "consulate officer" talks them into it. Bank fraud tools watch transactions, not the
conversation. **16.9M Californians** speak a language other than English at home, and scammers target them in-language.

## The product
**▶ Live phone demo (`demo.html`):** a member tries to wire $18,500. PauseGuard pauses, nine agents decide, and the payment is cancelled.

![Phone demo](docs/screenshots/5_demo.png)

| Member scam checker (`app.html`) | Bank fraud-ops console (`console.html`) |
|---|---|
| ![App](docs/screenshots/2_app_verdict.png) | ![Console](docs/screenshots/4_console.png) |

- **Pause & Check:** paste a text, email, chat or call script and get a verdict in seconds, in English, Spanish or Chinese
- **9 cooperating agents:** Intake → Signal → Context → Risk → Typology → Coach → Action → Trusted Circle → Case
- **Explainable:** the exact risky words are highlighted, and a full agent trace is kept for audit
- **Trusted Circle:** a one-tap "call me before I pay" message breaks the scammer's demand for secrecy
- **California elder-abuse support:** High-risk cases for members 65+ get SOC 342 review notes (Cal. WIC §15630.1)
- **Guardrail:** *AI can escalate, never de-escalate.* IBM Granite can add red flags, but it can never lower the deterministic score

![Chinese example](docs/screenshots/3_app_chinese.png)

## Results (rules-only mode, synthetic data)
| Dataset | Purpose | Scams rated High/Critical | Scams with any warning | False alarms |
|---|---|---|---|---|
| dev (45, EN/ES/中文) | Used to build the rules | 100% | 100% | 0% |
| holdout1 (12, EN) | First unseen test; its misses led to new rules | 100% | 100% | 0% |
| **holdout2 (12, EN)** | **Blind: written before those fixes** | **50%** | **88%** | **0%** |
| **multilingual (12, ES/中文)** | **Blind: written before the ES/ZH rules** | **88%** | **100%** | **0%** |

Run it yourself: `python3 -m pauseguard.evaluate`. The blind rows are the honest numbers, and Granite review targets the gap.

## How it's built
```
rules/rules.json        ONE multilingual rulebook: 15 signals, 9 playbooks, safety floors, all texts (EN/ES/ZH)
assets/js/engine.js     Browser engine (9 agents) — runs the website with no server
pauseguard/             Python reference engine (same rules) + IBM Granite/watsonx.ai client + evaluation
tests/test_parity.py    Proves both engines give identical results on all 81 test messages
assets/js/granite.js    IBM Granite via Ollama, called from the browser (messages stay on your computer)
index.html · demo.html · app.html · console.html   Landing (with SVG figures), phone demo, member app, bank console
assets/js/charts.js     Hand-built animated SVG charts: FTC trend, architecture diagram, score waterfall, results
docs/                   Statements, video script, IBM Bob prompts, business model, checklist
bob_sessions/           IBM Bob task session screenshots
```
**Design system "Midnight Lime":** midnight `#07080A`, electric lime `#C6F432` and iris `#8B7CFF` (used for AI and IBM Granite),
with Instrument Serif italics, Geist and Geist Mono. Motion includes an aurora and flow-field hero, a kinetic scam-phrase marquee,
a metaball risk orb, gradient-border glass and spotlight cards, and it respects `prefers-reduced-motion`.

## Run it on your computer (Mac)
```bash
cd pauseguard
python3 -m http.server 8000          # then open http://localhost:8000
python3 -m pytest -q                  # all tests (parity test needs Node.js, otherwise it's skipped)
python3 -m pauseguard.evaluate        # accuracy report
```

### Turn on IBM Granite (optional, recommended for the demo)
1. Install Ollama from https://ollama.com/download and open it.
2. In Terminal, run `ollama pull granite4.1:3b`.
3. Open `http://localhost:8000/app.html`. The top-right pill turns green: **IBM Granite connected**.

If it stays grey, run `launchctl setenv OLLAMA_ORIGINS "*"`, quit and reopen Ollama, then reload the page.
The public website runs in rules mode (free hosting has no AI model). Every agent still works there.

## How we used IBM Bob
Bob IDE was our development partner. We used `/init` for project context, Plan → Code mode to build the Korean
language pack, and Bob for edge-case tests, code review, architecture docs and our Git/PR workflow. Details are in
[`docs/TECHNOLOGY_STATEMENT.md`](docs/TECHNOLOGY_STATEMENT.md), and session reports are in [`bob_sessions/`](bob_sessions/).

## Business model
It's free for people and costs credit unions **$0.10 per member per month** (pilot pricing). See [`docs/BUSINESS_MODEL.md`](docs/BUSINESS_MODEL.md).

## Data and privacy
All messages are **synthetic** and written by our team: no client data, no personal information, nothing from
social media. "Harborline" is fictional. Sources are in [`data/sources.md`](data/sources.md). Nothing you paste is
stored or sent to a server, and long numbers are redacted in case notes.

*Student proof of concept, not financial advice. If you think you've been scammed, call the number on the back of
your card and report it at ReportFraud.ftc.gov.* · License: MIT
