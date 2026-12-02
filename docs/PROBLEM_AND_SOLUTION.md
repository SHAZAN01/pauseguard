# PauseGuard: Problem and Solution Statement

**Challenge:** Revolutionizing Banking & Financial Services (team-defined problem statement)
**Team:** Shazan Ansar Mohammed and Saina Zardosht

## The problem
Americans reported losing a record **$15.9 billion** to fraud in 2025 (FTC, ~3 million reports). Imposter scams
were the most-reported type, fake banks caused the largest losses among business impersonators, text messages were
the top first contact, and bank payments carried the highest losses.

Bank fraud systems are built to catch *unauthorized* transactions. In these scams, the **customer authorizes the
payment** after a fake "fraud team," "IRS agent" or "grandchild" has manipulated them, in a text or call the bank
never sees. Customers need help at the moment of doubt, and banks need a warning **before** money moves.

## Our solution
**PauseGuard** is an agentic AI "pause button" a bank can build into its payment flow. The customer pastes the
suspicious text, email, chat or what the caller said, and can add payment details. An **orchestrator coordinates
nine agents** in seconds:

- **Signal:** 15 explainable red-flag rules plus link analysis; IBM Granite reviews the whole message
- **Transaction Context:** payment method, amount, new payee, who made first contact
- **Risk:** 0–100 score with safety floors for known scam scripts
- **Typology:** matches 8 scam playbooks
- **Coach:** Granite writes a calm, plain-language explanation
- **Action:** a safety plan, with damage-control steps if a code or money was already shared
- **Trusted Circle:** drafts a message asking someone the customer trusts to call before they pay
- **Case:** a redacted note with a recommended bank action (hold, warn, educate, allow)
- **Intake:** cleans the input

**Target users:** bank customers, especially older adults and people new to digital banking; and bank
fraud-operations teams, who get explainable cases and a scam-trend dashboard.

**Interaction:** paste the message and press *Pause & Check*. The customer sees a color-coded verdict with the risky
words highlighted, a step-by-step plan and a ready-to-send message to a trusted person.

## Why it is new
1. **It acts before an authorized payment** by reading the *conversation* and the *transaction* together,
   two signals that usually sit in separate systems.
2. **"AI can escalate, never de-escalate."** Granite can add red flags, but a deterministic Risk Agent sets the
   minimum score, so a model error cannot make a scam look "safe."
3. **The Trusted Circle feature breaks the secrecy scammers depend on.**
4. **It is explainable:** customers see the exact words behind each flag, and auditors see a full agent trace.

## Effectiveness and impact
On a blind synthetic test set written before our final rule changes, rules-only mode warned on **88% of scams**
(50% rated High or Critical) with **zero false alarms** on real messages. Granite review targets the remaining gap.
Rules mode runs in milliseconds, so it can sit on every payment screen. Each
stopped payment means less harm to customers, fewer reimbursements for the bank and more trust.
