# PauseGuard: Problem and Solution Statement

**Challenge:** Revolutionizing Banking & Financial Services · **Team:** Shazan Ansar Mohammed & Saina Zardosht (CSU Dominguez Hills)

## The problem
Americans reported losing about **$16 billion** to fraud in 2025, the most on record (FTC), and California reported
the **highest losses of any state** in the FTC's 2024 data.

In these scams, a fake "bank fraud team," "IRS agent," "grandchild" or "consulate officer" talks the member into
making the payment **themselves**. Bank fraud systems watch transactions, so an authorized payment looks normal,
and they never see the conversation. In California, **16.9 million residents speak a language other than English
at home**, and scammers target them in-language. The FBI found 35% of "Chinese embassy" scam victims lived in
California or New York.

## Our solution
**PauseGuard** is an agentic AI **pause button** that credit unions and community banks add to their payment flow.
Before a risky payment (a new payee, a large wire, P2P or crypto), the member pastes the message or what the
caller said. An orchestrator runs **nine agents**:

**Intake** (detects English, Spanish, Chinese, Korean) → **Signal** (15 multilingual red-flag rules plus an IBM Granite
review) → **Context** (payment details) → **Risk** (0–100 score with safety floors) → **Typology** (9 scam
playbooks, including consulate impostors) → **Coach** (a Granite explanation in plain language) → **Action**
(a safety plan, with damage control if a code or money was already shared) → **Trusted Circle** (a "call me
before I pay" message) → **Case** (a redacted note for the bank).

**Users:** members (especially older adults and immigrant communities) and bank fraud teams.
Members get a color-coded verdict in their language; analysts get a console of explainable cases and payment holds.

## What makes it new
1. **It intercepts the authorized payment** by reading the *conversation* and the *transaction* together.
2. **It is natively multilingual.** Detection and advice work in English, Español and 中文, not just a translated interface.
3. **It supports California law.** Bank staff are mandated reporters of elder financial abuse (Cal. WIC §15630.1).
   PauseGuard flags High-risk cases for members 65+ for SOC 342 review, but age never changes the score.
4. **AI can escalate, never de-escalate.** Deterministic agents set the minimum score, so a Granite error cannot make a scam look "safe."
5. **Trusted Circle** turns "don't tell anyone" into a prompt to tell someone.

## Effectiveness and business model
On blind test sets written before the rules they test, rules-only mode warned on **88% of English scams** and
**100% of Spanish and Chinese scams**, with **zero false alarms** on real messages. It runs in the browser in milliseconds.

**Revenue:** a free community tier drives adoption. Credit unions pay
**$0.10 per member per month** (pilot pricing). For a 50,000-member credit union that is $60,000 a year, which
breaks even after about 60 stopped scams at a $1,000 average loss. Enterprise plans add Granite on IBM
watsonx.ai. A new language or scam type is just a rulebook update, so PauseGuard scales to every community.
