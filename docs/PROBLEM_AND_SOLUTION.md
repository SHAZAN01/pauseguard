# PauseGuard: Problem and Solution Statement

**Team:** Shazan Ansar Mohammed & Saina Zardosht · CSU Dominguez Hills
**Challenge:** Revolutionizing Banking & Financial Services

## The problem
In 2025, Americans reported losing about **$16 billion** to fraud, the highest the FTC has ever recorded [1].
California reports the **highest losses of any state** [2].

Most scams don't hack an account. A fake "bank fraud team," "IRS agent," "grandson in jail" or "consulate officer"
talks the person into **sending the money themselves**. The bank sees a normal payment by its own customer and
never sees the conversation behind it.

Language makes it worse: **16.9 million Californians** speak a language other than English at home [3], and
scammers target them in their own language. The FBI found that 35% of "Chinese embassy" scam victims lived in
California or New York [4].

## Our solution
**PauseGuard** is an AI **"pause button"** that credit unions add to their banking app. It protects members,
especially older adults and immigrant families, and the credit union itself.

**How it works (pipeline)**

**Member starts a risky payment → PauseGuard pauses → 9 AI agents check the message → Member gets a verdict and
next step → Bank gets a case**

1. **Pause.** Before a large wire, Zelle, gift card or crypto payment, PauseGuard asks: *"Is someone telling you
   to pay?"* The member pastes the message.
2. **Check.** Nine agents work in order: Intake → Signal → Context → Risk → Typology → Coach → Action →
   Trusted Circle → Case. They find red flags, score risk 0–100 and name the scam.
3. **Protect.** The member gets the answer in their language and can cancel, hold for 24 hours or text someone
   they trust. The bank gets a case, plus elder-abuse report notes (SOC 342) for members 65+.

## What makes it different
- **It reads the conversation, not just the transaction.** That's where the scam happens.
- **Four languages:** English, Spanish, Chinese and Korean, with real scam rules in each.
- **Safe AI:** IBM Granite can raise the risk score but never lower it.
- **Fair and private:** age never changes the score, and nothing pasted is stored.

**Results:** on our test messages, including "blind" tests written before the rules, PauseGuard warned on
**88–100% of scams** with **zero false alarms**.

## Business model
| Plan | Price | For | Includes |
|---|---|---|---|
| **Community** | Free | People, senior centers, libraries | Web scam checker in 4 languages |
| **Credit Union** | **$0.10 per member / month** | Credit unions, community banks | Pause screen in their app, fraud console, elder-abuse notes, monthly scam report |
| **Enterprise** | Custom | Large banks | IBM watsonx.ai or on-site AI, system integration, support |

**Example:** a 50,000-member credit union pays **$60,000 a year**. At a $1,000 average loss, it breaks even after
stopping **about 60 scams**. The free tier brings in users; credit unions pay for protection.

## Sources
1. FTC, imposter scam data for 2025 (press release, 2026), ftc.gov
2. All About Cookies, FTC Consumer Sentinel 2024 analysis, allaboutcookies.org/fraud-statistics
3. USAFacts, U.S. Census ACS 2024, usafacts.org
4. FBI IC3, "Chinese Embassy Scam" alert, ic3.gov/PSA/2019/PSA190328
