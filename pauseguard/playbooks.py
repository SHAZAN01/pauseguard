"""Scam typologies and response playbooks.

Guidance is based on public consumer-protection advice (FTC, FBI IC3, CFPB).
See data/sources.md for the list of public websites used.
"""

from __future__ import annotations

from dataclasses import dataclass
from typing import Dict, Tuple


@dataclass(frozen=True)
class Playbook:
    id: str
    name: str
    keywords: Tuple[str, ...]
    signal_boost: Tuple[str, ...]  # signal ids that point to this type
    what_it_is: str
    verify: str  # the single safest way to check
    entities: Tuple[str, ...] = ()  # strong identifiers (count 2.5x a keyword)


PLAYBOOKS: Tuple[Playbook, ...] = (
    Playbook(
        "bank_impersonation", "Bank impersonation",
        ("bank", "fraud department", "fraud team", "debit card", "your account", "unusual activity", "card ending",
         "security team", "suspicious transaction", "fraud alert"),
        ("credentials", "safe_account", "secrecy"),
        "Someone pretends to be your bank's fraud team to get your codes or make you move money.",
        "Hang up. Call the number printed on the back of your card or in your bank's official app.",
        ("fraud department", "fraud team", "security department", "fraud alert", "fraud specialist", "safe account"),
    ),
    Playbook(
        "government_impostor", "Government impostor",
        ("irs", "social security", "medicare", "warrant", "federal", "sheriff", "court", "tax", "dmv", "fbi"),
        ("threat", "gift_card", "crypto"),
        "Someone claims to be a government agency and threatens you unless you pay right away.",
        "Government agencies don't demand payment by phone, text, gift card, or crypto. Look up the agency's real number.",
        ("irs", "social security", "medicare", "sheriff", "fbi", "dmv", "jury duty", "power billing", "disconnected"),
    ),
    Playbook(
        "tech_support", "Tech support scam",
        ("microsoft", "apple support", "virus", "hacked", "computer", "geek squad", "subscription", "renewal",
         "antivirus", "refund"),
        ("remote_access", "overpayment"),
        "A fake 'support agent' says your device is hacked or you're owed a refund, then takes control of it.",
        "Never let a caller control your device. Close the window and contact the company through its official site.",
        ("microsoft", "apple support", "geek squad", "antivirus", "amazon security", "paypal", "teamviewer", "anydesk"),
    ),
    Playbook(
        "family_emergency", "Family emergency (grandparent) scam",
        ("grandma", "grandpa", "jail", "bail", "accident", "hospital", "lawyer", "new number", "it's me"),
        ("family_emergency", "secrecy"),
        "Someone pretends to be a relative in trouble and begs for money fast and in secret.",
        "Hang up and call your family member on the number you already have, or ask a question only they'd know.",
        ("grandma", "grandpa", "jail", "bail", "new number", "hi mom", "hi dad"),
    ),
    Playbook(
        "delivery_toll", "Package / toll text scam",
        ("package", "delivery", "parcel", "usps", "fedex", "toll", "redelivery", "address", "shipment", "unpaid toll"),
        ("suspicious_link", "upfront_fee"),
        "A text says a package or toll payment is waiting, and the link steals your card details.",
        "Don't tap the link. Check your tracking number or toll account on the official website you type in yourself.",
        ("usps", "fedex", "toll", "redelivery", "package could not"),
    ),
    Playbook(
        "investment_romance", "Investment / romance scam",
        ("investment", "trading", "platform", "crypto", "returns", "profit", "mentor", "wrong number", "my love",
         "dear", "usdt"),
        ("romance_investment", "crypto", "too_good"),
        "A friendly stranger builds trust over days or weeks, then steers you into a fake investment.",
        "Never invest through a platform a new online contact recommends. Talk to someone you trust first.",
        ("trading platform", "usdt", "mentor", "wrong number", "my love", "investment opportunity"),
    ),
    Playbook(
        "job_overpayment", "Fake job / overpayment scam",
        ("job", "hiring", "remote position", "check", "equipment", "mystery shopper", "overpaid", "difference",
         "work from home"),
        ("overpayment", "upfront_fee"),
        "A 'job' or buyer sends a check, then asks you to send part of it back before it bounces.",
        "Never send money back from a check you just deposited. Wait until your bank confirms the check is real.",
        ("mystery shopper", "you are hired", "remote position", "sent you too much", "buy your", "deposit the check"),
    ),
    Playbook(
        "prize_lottery", "Prize / lottery scam",
        ("won", "winner", "prize", "lottery", "sweepstakes", "claim", "reward"),
        ("too_good", "upfront_fee", "gift_card"),
        "You're told you won something but must pay a fee first.",
        "You never have to pay to collect a real prize. Ignore it.",
        ("sweepstakes", "lottery", "you've won", "you have won"),
    ),
)

PLAYBOOK_BY_ID: Dict[str, Playbook] = {p.id: p for p in PLAYBOOKS}
UNKNOWN = Playbook("unknown", "No clear scam pattern", (), (), "This doesn't match a common scam pattern.",
                   "If in doubt, contact the company yourself using a number or website you already trust.")

OFFICIAL_RESOURCES = {
    "ftc": ("Report the scam to the FTC", "https://reportfraud.ftc.gov"),
    "identity": ("If your identity or SSN was shared", "https://www.identitytheft.gov"),
    "ic3": ("Report internet crime to the FBI", "https://www.ic3.gov"),
    "spam_text": ("Forward scam texts to 7726 (SPAM)", ""),
}
