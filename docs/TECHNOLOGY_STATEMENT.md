# PauseGuard: Technology Statement

**Team:** Shazan Ansar Mohammed & Saina Zardosht · CSU Dominguez Hills

## How we used IBM Bob
IBM Bob was our AI development partner. We planned the Bob tasks together and picked ones that make PauseGuard
**more useful to Californians** and our code **easier to understand**.

1. **Understanding the project (`/init`).** Bob read our whole repository and wrote `AGENTS.md` plus rules for its
   Code, Ask and Plan modes. These explain our nine agents, the rules that must never break (both engines give the
   same answer; age never changes a score) and how to run tests.
2. **Building a new feature (Plan → Code): Korean.** We chose Korean, one of California's largest immigrant languages. Bob first wrote a step-by-step plan, and we reviewed it together. Then it
   built the feature across 7 files:
   - Korean scam rules and translations;
   - Korean language detection;
   - a Korean screen in the app;
   - six Korean test messages and new tests.
   We checked every change before approving it, and all tests passed.

Bob's session screenshots are in `bob_sessions/`, and the exact prompts are in `docs/BOB_TASKS.md`.

## Other IBM technology
- **IBM Granite 4.1** (open source) powers two agents: Signal finds extra red flags, and Coach writes a calm
  explanation in the member's language. Granite runs locally with Ollama, so
  messages never leave the computer. The Python version supports **IBM watsonx.ai** for banks.
- **Safety rule:** Granite can only *raise* risk, never lower it. Unsafe answers are thrown out, and without a
  model the rules still work.

## GitHub setup, checks and reviews
- **Public repo:** github.com/SHAZAN01/pauseguard, with both of us as collaborators.
- **Automatic checks:** GitHub Actions runs all Python and JavaScript tests on every push. A "parity" test checks
  that the browser version and the Python version give exactly the same result on all 87 test messages.
- **Reviews:** we reviewed Bob's plans and changes before accepting them, and tested every page on laptop and phone.
- **Live site:** GitHub Pages hosts the website for free at shazan01.github.io/pauseguard.

## What we learned
- **Plan first, then code.** Bob's plan showed us every file a change would touch before anything was written.
- **Review AI work like a teammate's.** Bob was fast, but our tests and reviews are what made it trustworthy.
- **Use AI credits wisely.** Small, focused prompts get more done than one huge request.

## Team contribution (50/50)
| Shazan Ansar Mohammed | Saina Zardosht |
|---|---|
| Agent engine and scam rules | Problem research and sources |
| IBM Bob sessions and Granite integration | Scam scenarios and multilingual test messages |
| GitHub setup, automatic checks and website | Design direction, UX review and testing |
| Technology Statement | Problem & Solution Statement and video script |

**Together:** the idea, the California credit-union focus, planning the Bob tasks, reviewing Bob's work, and the video.

**Sources:** bob.ibm.com · ibm.com/granite · ollama.com
