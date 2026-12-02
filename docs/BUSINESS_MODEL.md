# PauseGuard: Business model (one page)

**One line:** PauseGuard is a multilingual, agentic AI "pause button" that California credit unions and community
banks add to their payment flow, so members stop scams *before* they send money.

## Customer and user
| | Who | Why they care |
|---|---|---|
| **Buyer** | California credit unions and community banks (fraud, member-experience and compliance leaders) | Fewer losses, disputes and reimbursements; elder-abuse reporting support (Cal. WIC §15630.1); member trust |
| **User** | Members, especially older adults and Spanish- and Chinese-speaking communities | A clear answer, in their language, at the moment of doubt |
| **Channel** | Senior centers, libraries, community groups (free tier) | Free scam checks for their communities; awareness that brings credit unions in |

## Revenue (illustrative pilot pricing)
| Plan | Price | Includes |
|---|---|---|
| Community | Free | Web checker in EN/ES/中文, safety plan, trusted-contact message |
| Credit Union | **$0.10 per active member per month** | Pause screen SDK, fraud-ops console, SOC 342 review flags, monthly trend report |
| Enterprise | Custom | Granite on IBM watsonx.ai or on-prem, core-banking integrations, SSO, SLA |

**Unit economics example:** 50,000 members × $0.10 × 12 = **$60,000/year**. At a $1,000 average loss per scam
(each institution enters its own figure), it breaks even after **60 stopped scams per year**, or about 12 per 10,000 members.

## Why it can win
- **Wedge:** existing fraud tools score *transactions*. PauseGuard reads the *conversation* behind an authorized
  payment, which is the gap imposter scams exploit.
- **Moat:** a multilingual rulebook of scam playbooks that improves with every case, explainable decisions
  regulators and auditors can follow, and an open model (Granite) that can run on the institution's own infrastructure.
- **Low cost to serve:** the engine runs in the browser or app in milliseconds. The LLM is only used where it adds value.

## Go-to-market
1. **Pilot:** one California credit union with a large Spanish- or Chinese-speaking membership. Measure warnings
   shown, payments paused and member feedback for 90 days.
2. **Community:** partner with senior centers and libraries on the free tier, and run in-language scam workshops.
3. **Expand:** add languages (Persian, Vietnamese, Tagalog) and scam playbooks, then publish a quarterly California scam report.

## Roadmap
- Korean language pack: done with IBM Bob. Next: Persian (Farsi), Vietnamese and Tagalog
- Mobile "share to PauseGuard" button for texts and screenshots (Granite Vision)
- Expose each agent as an IBM watsonx Orchestrate tool for bank workflows
- Anonymous, aggregated scam-trend sharing between partner credit unions

## Risks and how we handle them
| Risk | Mitigation |
|---|---|
| False alarms annoy members | 0% false alarms on our blind sets; Medium means a gentle tip, not a block |
| Model mistakes | Deterministic minimum score; Granite can only escalate |
| Privacy | Nothing stored, numbers redacted, open model can run on-prem |
| Scammers adapt | Rulebook updates in hours; Granite review catches new wording |

*Student proof of concept. Pricing and examples are illustrative, not a commercial offer.*
