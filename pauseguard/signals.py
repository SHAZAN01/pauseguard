"""Red-flag signal library for PauseGuard.

Each signal is a transparent, explainable rule. The Signal Agent runs these
rules first so every risk decision can be traced back to exact words in the
message. Granite (when available) may add extra signals from this same
taxonomy, but it can never invent new categories.
"""

from __future__ import annotations

import re
from dataclasses import dataclass
from typing import List, Optional, Tuple


@dataclass(frozen=True)
class Signal:
    id: str
    label: str
    weight: int
    patterns: Tuple[str, ...]
    why: str  # plain-language explanation shown to the customer
    negatable: bool = False  # True if "we will NEVER ask for X" should cancel it


@dataclass
class Hit:
    signal_id: str
    label: str
    weight: int
    why: str
    evidence: str
    span: Optional[Tuple[int, int]] = None
    source: str = "rule"  # "rule" or "granite"


SIGNALS: Tuple[Signal, ...] = (
    Signal(
        "urgency", "Pressure to act fast", 12,
        (r"\bwithin \d+ (?:hours?|minutes?|hrs?)\b", r"\bimmediately\b", r"\bact now\b",
         r"\bfinal (?:notice|warning)\b", r"\burgent(?:ly)?\b", r"\btoday only\b",
         r"\bright now\b", r"\bexpires? (?:today|tonight|in \d+)", r"\bbefore (?:midnight|end of day)\b"),
        "Scammers rush you so you don't stop to think or check with someone.",
    ),
    Signal(
        "threat", "Threats or fear", 18,
        (r"\barrest(?:ed)?\b", r"\bwarrant\b", r"\blawsuit\b", r"\blegal action\b",
         r"\bpolice\b", r"\bdeport(?:ed|ation)?\b", r"\bpenalt(?:y|ies)\b",
         r"\b(?:account|card|license) (?:will be |has been |is )?(?:closed|suspended|locked|frozen|blocked)\b",
         r"\bsuspended\b", r"\b(?:was|has been|been|got) hacked\b",
         r"\b(?:account|identity|information) (?:is |was |has been )?(?:exposed|compromised|stolen)\b"),
        "Real agencies and banks don't threaten arrest or instant account closure by text or phone.",
    ),
    Signal(
        "gift_card", "Asks for gift cards", 35,
        (r"\bgift ?cards?\b", r"\bgoogle play (?:card|codes?)\b", r"\bitunes\b", r"\bsteam (?:card|codes?)\b",
         r"\bscratch (?:off )?the (?:back|code)\b", r"\bcard numbers? on the back\b"),
        "No real bank, company, or government office will ever ask you to pay with gift cards.",
    ),
    Signal(
        "crypto", "Asks for cryptocurrency", 30,
        (r"\bbitcoin\b", r"\bcrypto(?:currency)?\b", r"\bbtc\b", r"\busdt\b", r"\btether\b",
         r"\bwallet address\b", r"\bbitcoin atm\b", r"\bcoin ?machine\b"),
        "Crypto payments are almost impossible to reverse, which is why scammers demand them.",
    ),
    Signal(
        "p2p_wire", "Asks for wire / instant payment", 18,
        (r"\bwire (?:transfer|the money|funds)\b", r"\bwestern union\b", r"\bmoneygram\b",
         r"\b(?:send|pay|transfer|refund|wire)\b[^.!?\n]{0,60}\b(?:zelle|venmo|cash ?app)\b",
         r"\b(?:zelle|venmo|cash ?app) (?:it |the money |me )?to\b", r"\b(?:zelle|venmo|cash ?app) (?:me|us)\b", r"\bsend (?:a )?(?:wire|payment) to\b"),
        "Wires and instant payment apps work like cash: once sent, the money is usually gone.",
    ),
    Signal(
        "credentials", "Asks for codes, PIN, or passwords", 30,
        (r"\bone[- ]time (?:code|passcode|password|pin)\b", r"\bverification code\b", r"\botp\b",
         r"\bpin\b", r"\bpassword\b", r"\bsocial security number\b", r"\bssn\b",
         r"\b(?:verify|confirm|update) your (?:account|identity|login|information|details|card)\b",
         r"\bsecurity code\b", r"\bcode (?:we|i) (?:just )?sent\b", r"\bread (?:me )?the code\b",
         r"\b\d-digit code\b", r"\b(?:confirm|give|share|tell|read) (?:\w+ ){0,3}(?:code|passcode)\b",
         r"\b(?:code|passcode) (?:you (?:receive|received|get)|we texted)\b", r"\b(?:update|confirm) your (?:card|payment|billing) (?:details|info(?:rmation)?)\b"),
        "Your bank will never ask you to share a one-time code, PIN, or password.",
        negatable=True,
    ),
    Signal(
        "safe_account", "Move money to a 'safe' account", 35,
        (r"\bsafe (?:account|wallet)\b", r"\bsecure (?:holding )?account\b",
         r"\bmove (?:your |all )?(?:money|funds|savings|balance)\b",
         r"\btransfer (?:your |all )?(?:money|funds|savings|balance) to\b", r"\bprotect your (?:money|funds|savings)\b"),
        "Banks never ask you to move money to a 'safe account' — that account belongs to the scammer.",
    ),
    Signal(
        "secrecy", "Asks you to keep it secret", 22,
        (r"\bdon'?t tell\b", r"\bdo not tell\b", r"\bkeep (?:this|it) (?:between us|secret|confidential|quiet)\b",
         r"\bdon'?t hang up\b", r"\bdo not hang up\b", r"\bdon'?t (?:call|contact|go to) (?:your|the) bank\b",
         r"\bdo not (?:call|contact|go to) (?:your|the) bank\b", r"\bdon'?t tell (?:the|your) bank\b",
         r"\bconfidential investigation\b", r"\bgag order\b",
         r"\btell no one\b", r"\bnot even your bank\b", r"\bplease don'?t call\b", r"\bkeep it quiet\b",
         r"\bdo not discuss\b"),
        "Secrecy cuts you off from people who could warn you. Real officials don't need it.",
    ),
    Signal(
        "remote_access", "Asks for remote access to your device", 30,
        (r"\banydesk\b", r"\bteamviewer\b", r"\bremote (?:access|desktop|support session)\b",
         r"\bscreen ?shar(?:e|ing)\b", r"\bdownload (?:this|the|our) (?:app|software|tool)\b",
         r"\binstall (?:this|the|our) (?:app|software|tool)\b",
         r"\b(?:fix|access|control|connect|repair)\w*\b[^.!?\n]{0,30}\bremotely\b",
         r"\bdownload our (?:secure |security )?app\b"),
        "Remote-access apps let a stranger see and control your device and your bank account.",
    ),
    Signal(
        "too_good", "Prize or guaranteed returns", 20,
        (r"\byou(?:'ve| have)? won\b", r"\bwinner\b", r"\bprize\b", r"\blottery\b", r"\bsweepstakes\b",
         r"\bguaranteed (?:returns?|profit|income)\b", r"\bdouble your (?:money|investment)\b",
         r"\brisk[- ]free\b", r"\b\d{2,3}% (?:returns?|profit|daily|weekly|monthly)\b",
         r"\b(?:you(?:'ve| have)? been|you were|were) selected\b", r"\bclaim (?:it|your (?:prize|reward|gift|funds))\b",
         r"\byou qualify for\b", r"\bgovernment grant\b"),
        "If you have to pay to get a prize, or returns are 'guaranteed', it's a scam.",
    ),
    Signal(
        "overpayment", "Refund / overpayment trick", 20,
        (r"\boverpaid\b", r"\boverpayment\b", r"\bsend (?:back )?the difference\b", r"\brefund the extra\b",
         r"\baccidentally (?:sent|deposited|refunded)\b", r"\bdeposit (?:the|this) check\b", r"\bsent you too much\b"),
        "Fake 'overpayments' get you to send real money back before the original payment bounces.",
    ),
    Signal(
        "upfront_fee", "Pay a fee to get money or a job", 18,
        (r"\bprocessing fee\b", r"\b(?:release|unlock|clearance|delivery|redelivery|customs) fee\b",
         r"\btraining fee\b", r"\bpay (?:a |the )?small fee\b", r"\bmystery shopper\b", r"\bequipment (?:check|fee)\b",
         r"\b(?:shipping|handling|activation|admin(?:istrative)?) fee\b", r"\bstarter kit\b"),
        "Legit jobs and prizes don't make you pay first.",
    ),
    Signal(
        "family_emergency", "Family emergency story", 15,
        (r"\bgrand(?:ma|pa|mother|father|son|daughter)\b", r"\bit'?s me\b", r"\bin jail\b", r"\bbail\b",
         r"\b(?:car )?accident\b", r"\bhospital\b", r"\bnew (?:phone )?number\b", r"\blost my phone\b"),
        "Scammers pose as a loved one in trouble. Hang up and call the person on a number you already know.",
    ),
    Signal(
        "impersonation", "Claims to be a bank, agency, or big company", 12,
        (r"\bfraud (?:department|team|alert|prevention)\b", r"\bsecurity (?:department|team)\b", r"\birs\b",
         r"\bsocial security (?:administration|office)\b", r"\bmedicare\b", r"\bdmv\b",
         r"\b(?:microsoft|apple|amazon|paypal|geek squad) (?:support|security|account|team)\b",
         r"\busps\b", r"\bfedex\b", r"\bups (?:package|parcel|delivery|shipment)\b", r"\btoll (?:services?|notice|balance)\b",
         r"\bfederal (?:agent|officer)\b", r"\bfbi\b", r"\bsheriff\b",
         r"\b(?:representative|specialist|agent) will (?:call|contact)\b", r"\bpolice department\b", r"\bofficer \w+\b"),
        "Anyone can fake a name or caller ID. Contact the organization yourself using a number you trust.",
    ),
    Signal(
        "romance_investment", "Online relationship pushing an investment", 22,
        (r"\bmy uncle\b.*\b(?:trading|platform)\b", r"\btrading platform\b", r"\binvestment (?:app|platform|opportunity)\b",
         r"\bmentor\b", r"\bmy (?:dear|love|darling|sweetheart)\b", r"\bwrong number\b"),
        "Strangers who build trust online and then talk about investing are a top cause of losses.",
    ),
)

SIGNAL_BY_ID = {s.id: s for s in SIGNALS}

URL_RE = re.compile(r"(?:https?://|www\.)[^\s<>\"']+|\b[a-z0-9-]+(?:\.[a-z0-9-]+)*\.(?:com|net|org|info|top|xyz|co|io|biz|site|online|link|click|live|us|cc)(?:/[^\s<>\"']*)?", re.I)
SHORTENERS = ("bit.ly", "tinyurl", "t.co/", "rb.gy", "cutt.ly", "is.gd", "ow.ly", "shorturl")
RISKY_TLDS = (".top", ".xyz", ".site", ".online", ".link", ".click", ".live", ".info", ".cc", ".biz")
LOOKALIKE_WORDS = ("secure", "verify", "login", "update", "account", "support", "alert", "unlock", "refund", "billing")

NEGATION_RE = re.compile(
    r"\b(?:never|not|won'?t|will not|don'?t|do not|cannot|can'?t|no one|nobody)\b[^.!?\n]{0,40}$", re.I
)


def _negated(text: str, start: int) -> bool:
    """True if the match is inside a sentence like 'we will never ask for your PIN'."""
    window = text[max(0, start - 60):start]
    return bool(NEGATION_RE.search(window))


def scan_links(text: str) -> List[Hit]:
    hits: List[Hit] = []
    for m in URL_RE.finditer(text):
        url = m.group(0).rstrip(".,);")
        low = url.lower()
        reasons = []
        if any(s in low for s in SHORTENERS):
            reasons.append("uses a link shortener that hides the real website")
        host = re.sub(r"^https?://", "", low).split("/")[0]
        if host.endswith(RISKY_TLDS):
            reasons.append("uses an unusual web ending often used by scam sites")
        if host.count("-") >= 2 or (host.count("-") >= 1 and any(w in host for w in LOOKALIKE_WORDS)):
            reasons.append("looks like a copy-cat address (extra words and dashes)")
        if re.match(r"^\d{1,3}(?:\.\d{1,3}){3}", host):
            reasons.append("is a raw number address, not a real company website")
        if low.startswith("http://"):
            reasons.append("is not a secure (https) link")
        if reasons:
            hits.append(Hit(
                "suspicious_link", "Suspicious link", 20 if len(reasons) == 1 else 28,
                "This link " + "; ".join(reasons) + ". Type the company's address yourself instead.",
                url, (m.start(), m.start() + len(url)),
            ))
    return hits


def scan(text: str) -> List[Hit]:
    """Run every rule. Returns one Hit per signal (first evidence) plus link hits."""
    hits: List[Hit] = []
    for sig in SIGNALS:
        for pat in sig.patterns:
            found = None
            for m in re.finditer(pat, text, re.I | re.S):
                if sig.negatable and _negated(text, m.start()):
                    continue
                found = m
                break
            if found:
                hits.append(Hit(sig.id, sig.label, sig.weight, sig.why, found.group(0),
                                (found.start(), found.end())))
                break
    hits.extend(scan_links(text))
    return hits


def all_spans(text: str) -> List[Tuple[int, int]]:
    """Every matching span (for highlighting), skipping negated ones."""
    spans: List[Tuple[int, int]] = []
    for sig in SIGNALS:
        for pat in sig.patterns:
            for m in re.finditer(pat, text, re.I | re.S):
                if sig.negatable and _negated(text, m.start()):
                    continue
                if m.end() - m.start() <= 120:
                    spans.append((m.start(), m.end()))
    for h in scan_links(text):
        if h.span:
            spans.append(h.span)
    spans.sort()
    merged: List[Tuple[int, int]] = []
    for s, e in spans:
        if merged and s <= merged[-1][1]:
            merged[-1] = (merged[-1][0], max(merged[-1][1], e))
        else:
            merged.append((s, e))
    return merged
