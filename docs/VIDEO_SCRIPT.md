# 3-minute demo video script (max 3:00, demo ≥ 90 seconds)

**Record:** on your Mac, press `Cmd + Shift + 5` → *Record Entire Screen* → *Options* → choose your microphone.
**Before you record:** run the app **locally with Granite connected** (the sidebar must say *IBM Granite via
Ollama*), zoom the browser to 110%, close other tabs, and open Bob IDE with the PauseGuard project.
**Upload:** YouTube → Visibility: **Unlisted** (anyone with the link can watch). Test the link in a private window.

| Time | Speaker | On screen | Narration (read naturally) |
|---|---|---|---|
| 0:00–0:20 | Saina | Title slide or the app's home screen | "In 2025, Americans reported losing a record 15.9 billion dollars to fraud. The biggest problem is that in most scams the customer approves the payment themselves, after a fake bank agent or a fake grandchild talks them into it. Banks only see the payment, not the conversation." |
| 0:20–0:40 | Saina | Home screen → "How it works" tab diagram | "We built PauseGuard, an agentic AI pause button for banking apps. Before you send money, paste the message or what the caller said. Nine AI agents, coordinated by an orchestrator and powered by IBM Granite, check it in seconds." |
| 0:40–1:25 | Shazan | Pick sample **S02 'Safe account' transfer call** → Pause & Check | "Here's a classic: someone from the 'security department' tells you to move your savings to a 'safe account' and not to hang up. PauseGuard rates it Critical. [Say the score on screen.] It highlights the exact words, safe account, don't hang up, account compromised, and explains each one in plain language. Granite wrote this explanation, but our Risk Agent sets the minimum score. The AI can raise the risk, never lower it." |
| 1:25–1:50 | Shazan | Scroll to Safety plan + Trusted Circle + Case note | "The customer gets a step-by-step safety plan and a ready-to-send message to someone they trust, because scammers depend on secrecy. The bank's fraud team gets a redacted case note with a recommended action: hold this payment and call the customer." |
| 1:50–2:05 | Shazan | Open "Payment details", tick "Already sent money" → re-check; then switch **Language → Español** | "If the customer already shared a code or sent money, PauseGuard switches to damage control, with urgent steps first. With IBM Bob we also added Spanish, so more customers are protected." |
| 2:05–2:15 | Saina | Paste sample **L01** (real bank alert) → Low | "And it doesn't cry wolf. A real bank alert that says 'we will never ask for your code' is rated Low." |
| 2:15–2:45 | Saina | **Bob IDE**: show Tasks list → open the Spanish feature task (plan + diffs) → the test task → `bob_sessions` folder | "IBM Bob was our development partner. We used /init to give Bob project context, Plan and Code mode to build the Spanish feature, Bob-generated edge-case tests, and Bob's code review before every merge. Every Bob session summary is in our repo's bob_sessions folder." |
| 2:45–3:00 | Shazan | Bank fraud-ops tab (holdout2 metrics) | "On a blind test set, PauseGuard warned on 88 percent of scams with zero false alarms, and Granite closes the gap. PauseGuard: pause, check, protect." |

**Note:** The Español step only works after Bob task B2 (Spanish feature) is merged. If you skipped B2, cut that sentence.

**Tips:** Rehearse once with a timer. If you run long, shorten the 1:50–2:05 part first. Keep the cursor slow.
Speak calmly. Clear audio matters more than fancy edits.
