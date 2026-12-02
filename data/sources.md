# Data and public sources

## Datasets in this repo (all synthetic)
| File | Messages | Purpose |
|---|---|---|
| `sample_messages.json` | 51 (EN, ES, 中文, 한국어) | Development set used to build the rules, and the app's examples |
| `holdout_messages.json` | 12 (EN) | First unseen test; its misses guided general rule fixes |
| `holdout2_messages.json` | 12 (EN) | Written **before** those fixes and never tuned on (blind) |
| `holdout_ml_messages.json` | 12 (ES, 中文) | Written **before** the Spanish/Chinese rules (blind) |

Our team wrote every message from public descriptions of common scam types. They contain **no client data, no
personal information, and nothing collected from social media**. "Harborline Bank" and "Harborline Credit Union"
are fictional. Phone numbers use the reserved 555 range, and web addresses are made up. Members, cities and
amounts in the bank console are generated deterministically for the demo.

## Public websites used (statistics and safety guidance only)
| Source | Used for |
|---|---|
| FTC press release on 2025 imposter-scam data (ftc.gov) | About $16B reported fraud losses in 2025; imposter scams most reported |
| All About Cookies analysis of FTC Consumer Sentinel data (allaboutcookies.org/fraud-statistics) | California had the highest reported fraud losses of any state ($1.68B, 2024 data) |
| USAFacts / U.S. Census ACS (usafacts.org) | 16.9M Californians speak a language other than English at home (2024) |
| FBI IC3 PSA "Chinese Embassy Scam" (ic3.gov) | 35% of victims lived in California or New York; consulate scam pattern |
| FCC and SFPD consumer warnings | Consulate and overseas-police impersonation patterns targeting Chinese speakers |
| California Welfare & Institutions Code §15630.1; CDSS form SOC 342 (cdss.ca.gov) | Financial-institution staff are mandated reporters of elder financial abuse |
| California DFPI (dfpi.ca.gov) | Where Californians can report crypto and investment scams |
| ReportFraud.ftc.gov, IdentityTheft.gov, ic3.gov | Official reporting and recovery resources shown in safety plans |

No data was copied from these sites. They were used as references, and statistics are quoted with attribution.
