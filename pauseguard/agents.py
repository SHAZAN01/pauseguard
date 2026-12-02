"""PauseGuard multi-agent pipeline.

Orchestrator -> Intake -> Signal -> Context -> Risk -> Typology -> Coach -> Action -> Guardian -> Case

Design rule: deterministic agents make every decision traceable. IBM Granite
(when connected) can add red flags and write the plain-language explanation,
but it can only ESCALATE risk, never lower it.
"""

from __future__ import annotations

import hashlib
import json
import re
import time
from dataclasses import asdict, dataclass, field
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional, Tuple

from .llm import GraniteClient
from .playbooks import OFFICIAL_RESOURCES, PLAYBOOK_BY_ID, PLAYBOOKS, UNKNOWN, Playbook
from .signals import SIGNAL_BY_ID, Hit, scan

PAYMENT_METHODS = {
    "none": ("No payment yet", 0),
    "card": ("Debit / credit card", 0),
    "bank_transfer": ("Bank transfer (ACH)", 8),
    "p2p": ("Zelle / Venmo / Cash App", 12),
    "wire": ("Wire transfer", 15),
    "gift_card": ("Gift cards", 30),
    "crypto": ("Crypto / Bitcoin ATM", 30),
}
SHARED_OPTIONS = {
    "code": "A one-time code",
    "password": "A password or PIN",
    "card": "Card number",
    "ssn": "Social Security number",
    "remote": "Installed an app / gave remote access",
    "money": "Already sent money",
}
LEVELS = (("Low", 0), ("Medium", 25), ("High", 50), ("Critical", 80))


@dataclass
class PaymentContext:
    method: str = "none"
    amount: float = 0.0
    new_payee: bool = False
    they_contacted_me: bool = False
    already_shared: List[str] = field(default_factory=list)


@dataclass
class TraceStep:
    agent: str
    action: str
    outcome: str
    ms: float
    used_granite: bool = False
    skipped: bool = False


@dataclass
class Assessment:
    score: int
    level: str
    playbook_id: str
    playbook_name: str
    hits: List[Hit]
    context_points: List[str]
    explanation: str
    actions: List[Dict[str, Any]]
    trusted_message: Optional[str]
    case_note: Dict[str, Any]
    trace: List[TraceStep]
    granite_used: bool
    backend_label: str

    def to_dict(self) -> Dict[str, Any]:
        return asdict(self)


def level_for(score: int) -> str:
    current = "Low"
    for name, floor in LEVELS:
        if score >= floor:
            current = name
    return current


def redact(text: str) -> str:
    """Remove long digit runs (card/phone/account numbers) before anything is logged."""
    return re.sub(r"\d[\d\- ]{5,}\d", "[redacted]", text)


# ------------------------------------------------------------------ agents
class SignalAgent:
    name = "Signal Agent"

    def run(self, text: str, llm: GraniteClient) -> Tuple[List[Hit], Optional[str], bool]:
        hits = scan(text)
        granite_type = None
        used = False
        if llm.available and text.strip():
            allowed = sorted(SIGNAL_BY_ID)
            types = [p.id for p in PLAYBOOKS] + ["unknown"]
            data = llm.chat_json(
                "You are a bank fraud analyst. Classify scam red flags. Reply with JSON only.",
                "Allowed flag ids: " + ", ".join(allowed) + "\nAllowed scam types: " + ", ".join(types) +
                '\nReturn {"flags": [flag ids present], "scam_type": "<one type>"}.\n'
                "Only include a flag if the message clearly shows it.\n\nMESSAGE:\n" + text[:3000],
            )
            if data:
                used = True
                have = {h.signal_id for h in hits}
                for fid in data.get("flags", []) if isinstance(data.get("flags"), list) else []:
                    if fid in SIGNAL_BY_ID and fid not in have:
                        sig = SIGNAL_BY_ID[fid]
                        hits.append(Hit(fid, sig.label, max(5, sig.weight // 2), sig.why,
                                        "Detected by IBM Granite from the overall message", None, "granite"))
                        have.add(fid)
                st = data.get("scam_type")
                if st in PLAYBOOK_BY_ID:
                    granite_type = st
        return hits, granite_type, used


class ContextAgent:
    name = "Transaction Context Agent"

    def run(self, ctx: PaymentContext) -> Tuple[int, List[str]]:
        pts, notes = 0, []
        label, p = PAYMENT_METHODS.get(ctx.method, ("Unknown", 0))
        if p:
            pts += p
            notes.append(f"Payment method is {label.lower()} (+{p})")
        if ctx.new_payee:
            pts += 10
            notes.append("Paying someone new (+10)")
        if ctx.they_contacted_me:
            pts += 10
            notes.append("They contacted you first (+10)")
        if ctx.amount >= 5000:
            pts += 15
            notes.append("Large amount, $5,000 or more (+15)")
        elif ctx.amount >= 1000:
            pts += 8
            notes.append("Amount is $1,000 or more (+8)")
        return pts, notes


class RiskAgent:
    name = "Risk Agent"

    def run(self, hits: List[Hit], context_pts: int, ctx: PaymentContext) -> Tuple[int, List[str]]:
        ids = {h.signal_id for h in hits}
        keep = 1.0
        for h in hits:
            keep *= 1 - min(h.weight, 60) / 100
        keep *= 1 - min(context_pts, 60) / 100
        score = round(100 * (1 - keep))
        rules = []

        def floor(cond: bool, value: int, why: str) -> None:
            nonlocal score
            if cond and score < value:
                score = value
                rules.append(why)

        pay_ask = bool(ids & {"gift_card", "crypto", "p2p_wire"}) or ctx.method in {"gift_card", "crypto", "wire", "p2p"}
        floor("safe_account" in ids, 88, "'Safe account' request is a known bank-scam script")
        floor(bool(ids & {"gift_card", "crypto"}) and bool(ids & {"impersonation", "threat"}), 88,
              "Official-sounding demand for gift cards or crypto")
        floor("secrecy" in ids and pay_ask, 82, "Secrecy combined with a payment request")
        floor("romance_investment" in ids and bool(ids & {"crypto", "too_good"}), 82,
              "Online contact pushing crypto investment")
        floor("credentials" in ids and bool(ids & {"impersonation", "urgency", "threat"}), 78,
              "Asks for codes/passwords while posing as an organization or rushing you")
        floor("remote_access" in ids, 72, "Remote-access request")
        floor("crypto" in ids and "too_good" in ids, 80, "Crypto 'investment' with promised returns")
        floor("too_good" in ids and bool(ids & {"upfront_fee", "gift_card"}), 75, "Pay-to-claim prize or grant")
        floor("crypto" in ids and "credentials" in ids, 80, "Crypto request plus codes or account details")
        floor("overpayment" in ids and pay_ask, 75, "Overpayment refund paid by hard-to-reverse method")
        floor("suspicious_link" in ids and bool(ids & {"urgency", "threat", "upfront_fee", "impersonation"}), 60,
              "Suspicious link plus pressure or a fee")
        floor(bool(ctx.already_shared), 80, "Customer already shared sensitive info or money")
        return min(score, 99), rules


class TypologyAgent:
    name = "Typology Agent"

    def run(self, text: str, hits: List[Hit], granite_type: Optional[str]) -> Playbook:
        low = text.lower()
        ids = {h.signal_id for h in hits}
        best, best_score = UNKNOWN, 0.0
        if not hits:
            return UNKNOWN  # never label a clean message with a scam type
        for pb in PLAYBOOKS:
            s = (sum(1 for k in pb.keywords if k in low) + 2.5 * sum(1 for e in pb.entities if e in low)
                 + 1.5 * len(ids & set(pb.signal_boost)))
            if s > best_score:
                best, best_score = pb, s
        if granite_type and best_score < 3.0:
            return PLAYBOOK_BY_ID[granite_type]
        return best if best_score >= 1.5 else UNKNOWN


class CoachAgent:
    name = "Coach Agent"

    def template(self, score: int, level: str, pb: Playbook, hits: List[Hit]) -> str:
        if level == "Low" and not hits:
            return ("PauseGuard didn't find common scam warning signs in this message. "
                    "That doesn't guarantee it's safe — if it asks for money or personal details, "
                    "contact the company yourself using a number or website you already trust.")
        top = sorted(hits, key=lambda h: -h.weight)[:3]
        reasons = "\n".join(f"- **{h.label}:** {h.why}" for h in top)
        intro = {
            "Critical": "Stop — this looks like a scam.",
            "High": "Be very careful — this has strong scam warning signs.",
            "Medium": "Slow down — this has some warning signs.",
            "Low": "This looks mostly normal, but stay alert.",
        }[level]
        kind = f" It matches the **{pb.name.lower()}** pattern. {pb.what_it_is}" if pb.id != "unknown" else ""
        return f"{intro}{kind}\n\n{reasons}\n\n**Safest next step:** {pb.verify}"

    def run(self, text: str, score: int, level: str, pb: Playbook, hits: List[Hit],
            llm: GraniteClient) -> Tuple[str, bool]:
        base = self.template(score, level, pb, hits)
        if not llm.available or not hits:
            return base, False
        facts = {
            "risk_score": score, "risk_level": level, "scam_type": pb.name,
            "red_flags": [{"flag": h.label, "evidence": h.evidence[:80]} for h in hits[:6]],
            "safest_next_step": pb.verify,
        }
        out = llm.chat(
            "You are PauseGuard, a calm, kind bank safety coach. Write for a stressed customer at a "
            "6th-grade reading level. Use ONLY the facts given. Maximum 4 short sentences. "
            "Do not include any links or phone numbers. If risk_level is High or Critical, clearly say "
            "not to pay or share anything. End with the safest next step.",
            json.dumps(facts),
            max_tokens=220,
        )
        if not out or len(out) < 40 or "http" in out.lower() or re.search(r"\d{3}[-.\s]\d{3}[-.\s]\d{4}", out):
            return base, False
        if level in ("High", "Critical") and re.search(r"\b(?:is|looks|seems) (?:safe|legit|legitimate)\b", out, re.I):
            return base, False  # guardrail: never let the model downplay a high-risk case
        return out, True


class ActionAgent:
    name = "Action Agent"

    def run(self, level: str, pb: Playbook, hits: List[Hit], ctx: PaymentContext) -> List[Dict[str, Any]]:
        ids = {h.signal_id for h in hits}
        acts: List[Dict[str, Any]] = []

        def add(title: str, detail: str, urgent: bool = False) -> None:
            acts.append({"title": title, "detail": detail, "urgent": urgent})

        shared = set(ctx.already_shared)
        if "money" in shared:
            add("Call your bank's fraud line now", "Use the number on the back of your card. Ask them to stop or "
                "recall the payment — the sooner you call, the better the chance.", True)
        if shared & {"code", "password", "card"}:
            add("Lock your account", "Freeze your card in your bank app and change your online banking password "
                "from a device you trust.", True)
        if "ssn" in shared:
            add("Protect your identity", "Go to IdentityTheft.gov for a recovery plan and consider a credit freeze "
                "with the three credit bureaus.", True)
        if "remote" in shared:
            add("Disconnect and clean your device", "Turn off Wi-Fi, uninstall the remote-access app, and have the "
                "device checked before using online banking again.", True)

        if level in ("High", "Critical"):
            add("Don't pay, don't reply, don't click", "Stop all contact. Do not send money, codes, or personal "
                "details.", not shared)
            add("Verify on your own", pb.verify)
            if pb.id == "family_emergency" or "secrecy" in ids:
                add("Tell someone you trust", "Scammers rely on secrecy. A 2-minute call with family or a friend can "
                    "stop a loss.")
        elif level == "Medium":
            add("Pause before acting", "Don't use links or numbers in the message. " + pb.verify)
        else:
            add("Stay alert", "If it later asks for money, codes, or personal info, run it through PauseGuard again.")

        if level != "Low":
            name, url = OFFICIAL_RESOURCES["ftc"]
            add(name, f"Reporting helps stop scammers: {url}")
            if "suspicious_link" in ids or pb.id == "delivery_toll":
                add(OFFICIAL_RESOURCES["spam_text"][0], "Then delete the text. Most U.S. carriers support this.")
            if pb.id in ("investment_romance", "tech_support") or "crypto" in ids:
                name, url = OFFICIAL_RESOURCES["ic3"]
                add(name, url)
        return acts


class GuardianAgent:
    name = "Trusted Circle Agent"

    def run(self, level: str, pb: Playbook, hits: List[Hit], ctx: PaymentContext) -> Optional[str]:
        if level not in ("High", "Critical"):
            return None
        top = [h.label.lower() for h in sorted(hits, key=lambda h: -h.weight)[:2]]
        ask = "send money" if ctx.method != "none" or {h.signal_id for h in hits} & {
            "gift_card", "crypto", "p2p_wire", "safe_account", "overpayment", "upfront_fee"} else "share personal information"
        reason = " and ".join(top) if top else "several warning signs"
        return (f"Hi, it's me. I got a message asking me to {ask}. My bank's PauseGuard tool flagged it as "
                f"{level.upper()} risk ({pb.name.lower()}: {reason}). Can you call me before I do anything? "
                f"I'm not sending anything until we talk.")


class CaseAgent:
    name = "Case Agent"

    def run(self, text: str, score: int, level: str, pb: Playbook, hits: List[Hit], ctx: PaymentContext) -> Dict[str, Any]:
        bank_action = {
            "Critical": "HOLD payment; outbound call to customer on number of record; flag payee",
            "High": "Show full-screen scam warning; require customer confirmation; 24h payment delay offered",
            "Medium": "Show in-app education card before payment",
            "Low": "Allow; no action",
        }[level]
        case_id = "PG-" + hashlib.sha256(text.encode("utf-8")).hexdigest()[:10].upper()
        return {
            "case_id": case_id,
            "created_utc": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
            "risk_score": score,
            "risk_level": level,
            "typology": pb.name,
            "signals": [h.signal_id for h in hits],
            "payment_context": {
                "method": ctx.method, "amount": ctx.amount, "new_payee": ctx.new_payee,
                "inbound_contact": ctx.they_contacted_me, "already_shared": ctx.already_shared,
            },
            "recommended_bank_action": bank_action,
            "message_excerpt_redacted": redact(text[:200]),
        }


# ------------------------------------------------------------------ orchestrator
class Orchestrator:
    """Plans which agents run, executes them, and records an auditable trace."""

    def __init__(self, llm: Optional[GraniteClient] = None) -> None:
        self.llm = llm or GraniteClient()

    def assess(self, text: str, ctx: Optional[PaymentContext] = None) -> Assessment:
        ctx = ctx or PaymentContext()
        trace: List[TraceStep] = []
        granite_used = False

        def step(agent: str, action: str, outcome: str, t0: float, g: bool = False, skipped: bool = False) -> None:
            trace.append(TraceStep(agent, action, outcome, round((time.perf_counter() - t0) * 1000, 1), g, skipped))

        t = time.perf_counter()
        clean = (text or "").strip()
        n_links = len(re.findall(r"https?://|www\.", clean, re.I))
        step("Intake Agent", "Normalize message", f"{len(clean)} chars, {n_links} link(s); numbers redacted in logs", t)

        t = time.perf_counter()
        hits, granite_type, g = SignalAgent().run(clean, self.llm)
        granite_used |= g
        n_g = sum(1 for h in hits if h.source == "granite")
        step("Signal Agent", "Scan 15 red-flag rules + link check" + (" + Granite review" if g else ""),
             f"{len(hits)} red flag(s)" + (f" ({n_g} added by Granite)" if n_g else ""), t, g)

        t = time.perf_counter()
        cpts, cnotes = ContextAgent().run(ctx)
        step("Transaction Context Agent", "Score payment context", f"+{cpts} context points", t)

        t = time.perf_counter()
        score, rules = RiskAgent().run(hits, cpts, ctx)
        level = level_for(score)
        step("Risk Agent", "Combine signals + apply safety floors",
             f"{score}/100 → {level}" + (f"; floor: {rules[-1]}" if rules else ""), t)

        t = time.perf_counter()
        pb = TypologyAgent().run(clean, hits, granite_type)
        step("Typology Agent", "Match scam playbook", pb.name, t, bool(granite_type))

        t = time.perf_counter()
        explanation, g = CoachAgent().run(clean, score, level, pb, hits, self.llm)
        granite_used |= g
        step("Coach Agent", "Explain in plain language", "Granite explanation" if g else "Template explanation", t, g)

        t = time.perf_counter()
        actions = ActionAgent().run(level, pb, hits, ctx)
        step("Action Agent", "Build next-step plan", f"{len(actions)} step(s), "
             f"{sum(a['urgent'] for a in actions)} urgent", t)

        t = time.perf_counter()
        msg = GuardianAgent().run(level, pb, hits, ctx)
        if msg:
            step("Trusted Circle Agent", "Draft message to a trusted person", "Draft ready", t)
        else:
            step("Trusted Circle Agent", "Draft message to a trusted person", "Skipped (risk below High)", t, skipped=True)

        t = time.perf_counter()
        case = CaseAgent().run(clean, score, level, pb, hits, ctx)
        step("Case Agent", "Create redacted case note for bank fraud team",
             "Bank action: " + case["recommended_bank_action"].split(";")[0], t)

        return Assessment(score, level, pb.id, pb.name, hits, cnotes, explanation, actions, msg, case, trace,
                          granite_used, self.llm.label)
