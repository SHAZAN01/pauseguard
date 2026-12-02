"""PauseGuard multi-agent pipeline (Python reference engine).

Orchestrator -> Intake -> Signal -> Context -> Risk -> Typology -> Coach -> Action -> Trusted Circle -> Case

Design rule: deterministic agents make every decision traceable. IBM Granite
(when connected) can add red flags and write the plain-language explanation,
but it can only ESCALATE risk, never lower it.

The browser engine (assets/js/engine.js) implements the same logic from the same
rules/rules.json. tests/test_parity.py checks that both engines give identical results.
"""

from __future__ import annotations

import hashlib
import json
import math
import re
import time
from dataclasses import asdict, dataclass, field
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional, Tuple

from .llm import GraniteClient
from .playbooks import playbook, playbooks, unknown
from .rules import rules, tr
from .signals import Hit, scan

LANGS = ("en", "es", "zh", "ko")


@dataclass
class PaymentContext:
    method: str = "none"
    amount: float = 0.0
    new_payee: bool = False
    they_contacted_me: bool = False
    already_shared: List[str] = field(default_factory=list)
    elder: bool = False  # member is 65+ (California elder financial abuse rules)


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
    level_label: str
    lang: str
    playbook_id: str
    playbook_name: str
    hits: List[Hit]
    context_points: List[str]
    explanation: str
    actions: List[Dict[str, Any]]
    trusted_message: Optional[str]
    case_note: Dict[str, Any]
    trace: List[TraceStep]
    floor_reasons: List[str]
    granite_used: bool
    backend_label: str
    context_score: int = 0

    def to_dict(self) -> Dict[str, Any]:
        return asdict(self)


def level_for(score: int) -> str:
    current = "Low"
    for name, floor in rules()["levels"]:
        if score >= floor:
            current = name
    return current


def redact(text: str) -> str:
    """Remove long digit runs (card/phone/account numbers) before anything is logged."""
    return re.sub(r"\d[\d\- ]{5,}\d", "[redacted]", text)


def detect_language(text: str) -> str:
    cfg = rules()["detect"]
    if re.search(cfg["hangul"], text):
        return "ko"
    if re.search(cfg["cjk"], text):
        return "zh"
    words = re.findall(r"[a-záéíóúñü]+", text.lower())
    hits = sum(1 for w in words if w in set(cfg["es_words"]))
    return "es" if hits >= cfg["es_min"] else "en"


def _js_round(x: float) -> int:
    """Round half up, exactly like JavaScript Math.round (Python's round() is banker's rounding)."""
    return int(math.floor(x + 0.5))


# ------------------------------------------------------------------ agents
class SignalAgent:
    name = "Signal Agent"

    def run(self, text: str, lang: str, llm: GraniteClient) -> Tuple[List[Hit], Optional[str], bool]:
        hits = scan(text, lang)
        granite_type: Optional[str] = None
        used = False
        if llm.available and text.strip():
            sig_by_id = {s["id"]: s for s in rules()["signals"]}
            types = [p["id"] for p in playbooks()] + ["unknown"]
            data = llm.chat_json(
                "You are a bank fraud analyst. Classify scam red flags in messages written in any language. "
                "Reply with JSON only.",
                "Allowed flag ids: " + ", ".join(sorted(sig_by_id)) + "\nAllowed scam types: " + ", ".join(types)
                + '\nReturn {"flags": [flag ids present], "scam_type": "<one type>"}.\n'
                "Only include a flag if the message clearly shows it.\n\nMESSAGE:\n" + text[:3000],
            )
            if data:
                used = True
                have = {h.signal_id for h in hits}
                flags = data.get("flags") if isinstance(data.get("flags"), list) else []
                for fid in flags:
                    if fid in sig_by_id and fid not in have:
                        s = sig_by_id[fid]
                        hits.append(Hit(fid, tr(s["label"], lang), max(5, s["weight"] // 2), tr(s["why"], lang),
                                        "IBM Granite", None, "granite"))
                        have.add(fid)
                st = data.get("scam_type")
                if st in types and st != "unknown":
                    granite_type = st
        return hits, granite_type, used


class ContextAgent:
    name = "Transaction Context Agent"

    def run(self, ctx: PaymentContext, lang: str) -> Tuple[int, List[str]]:
        c = rules()["context"]
        n = c["notes"]
        pts, notes = 0, []
        m = c["methods"].get(ctx.method, {"points": 0, "label": {"en": ctx.method}})
        if m["points"]:
            pts += m["points"]
            notes.append(tr(n["method"], lang).format(label=tr(m["label"], lang), p=m["points"]))
        if ctx.new_payee:
            pts += c["new_payee"]
            notes.append(tr(n["new_payee"], lang))
        if ctx.they_contacted_me:
            pts += c["inbound"]
            notes.append(tr(n["inbound"], lang))
        if ctx.amount >= c["amount_high"]:
            pts += c["amount_high_points"]
            notes.append(tr(n["amount_high"], lang))
        elif ctx.amount >= c["amount_mid"]:
            pts += c["amount_mid_points"]
            notes.append(tr(n["amount_mid"], lang))
        return pts, notes


class RiskAgent:
    name = "Risk Agent"

    def run(self, hits: List[Hit], context_pts: int, ctx: PaymentContext) -> Tuple[int, List[str]]:
        c = rules()["context"]
        ids = {h.signal_id for h in hits}
        keep = 1.0
        for h in hits:
            keep *= 1 - min(h.weight, 60) / 100
        keep *= 1 - min(context_pts, 60) / 100
        score = _js_round(100 * (1 - keep))
        pay_ask = bool(ids & set(c["pay_ask_signals"])) or ctx.method in c["pay_ask_methods"]
        reasons: List[str] = []
        for f in rules()["floors"]:
            ok = all(s in ids for s in f["all"]) and all(bool(ids & set(g)) for g in f["any"])
            if f["pay_ask"]:
                ok = ok and pay_ask
            if f["shared"]:
                ok = ok and bool(ctx.already_shared)
            if not f["all"] and not f["any"] and not f["pay_ask"] and not f["shared"]:
                ok = False
            if ok and score < f["value"]:
                score = f["value"]
                reasons.append(f["why"])
        return min(score, 99), reasons


class TypologyAgent:
    name = "Typology Agent"

    def run(self, text: str, hits: List[Hit], granite_type: Optional[str]) -> Dict[str, Any]:
        if not hits:
            return unknown()  # never label a clean message with a scam type
        cfg = rules()["typology"]
        low = text.lower()
        ids = {h.signal_id for h in hits}
        best, best_score = unknown(), 0.0
        for pb in playbooks():
            s = (sum(1 for k in pb["keywords"] if k in low)
                 + cfg["entity_weight"] * sum(1 for e in pb["entities"] if e in low)
                 + cfg["boost_weight"] * len(ids & set(pb["signal_boost"])))
            if s > best_score:
                best, best_score = pb, s
        if granite_type and best_score < cfg["granite_override_below"]:
            return playbook(granite_type)
        return best if best_score >= cfg["min_score"] else unknown()


class CoachAgent:
    name = "Coach Agent"

    def template(self, level: str, pb: Dict[str, Any], hits: List[Hit], lang: str) -> str:
        t = rules()["text"]
        if level == "Low" and not hits:
            return tr(t["coach_none"], lang)
        top = sorted(hits, key=lambda h: -h.weight)[:3]
        sep = "：" if lang in ("zh", "ko") else ":"
        reasons = "\n".join(f"- **{h.label}{sep}** {h.why}" for h in top)
        intro = tr(t["coach_intro"][level], lang)
        kind = ""
        if pb["id"] != "unknown":
            kind = tr(t["coach_kind"], lang).format(name=tr(pb["name"], lang).lower() if lang not in ("zh", "ko") else tr(pb["name"], lang),
                                                   what=tr(pb["what_it_is"], lang))
        return f"{intro}{kind}\n\n{reasons}\n\n{tr(t['next_step'], lang)} {tr(pb['verify'], lang)}"

    def run(self, score: int, level: str, pb: Dict[str, Any], hits: List[Hit], lang: str,
            llm: GraniteClient) -> Tuple[str, bool]:
        base = self.template(level, pb, hits, lang)
        if not llm.available or not hits:
            return base, False
        language = tr(rules()["text"]["granite_lang"], lang)
        facts = {
            "risk_score": score, "risk_level": level, "scam_type": tr(pb["name"], "en"),
            "red_flags": [{"flag": h.label, "evidence": h.evidence[:80]} for h in hits[:6]],
            "safest_next_step": tr(pb["verify"], lang),
        }
        out = llm.chat(
            "You are PauseGuard, a calm, kind bank safety coach. Write for a stressed customer at a "
            f"6th-grade reading level, in {language}. Use ONLY the facts given. Maximum 4 short sentences. "
            "Do not include any links or phone numbers. If risk_level is High or Critical, clearly say "
            "not to pay or share anything. End with the safest next step.",
            json.dumps(facts, ensure_ascii=False),
            max_tokens=260,
        )
        if not out or len(out) < 20 or "http" in out.lower() or re.search(r"\d{3}[-.\s]\d{3}[-.\s]\d{4}", out):
            return base, False
        if level in ("High", "Critical") and re.search(
                r"\b(?:is|looks|seems) (?:safe|legit|legitimate)\b|es seguro|parece seguro|是安全的|很安全", out, re.I):
            return base, False  # guardrail: the model may never downplay a high-risk case
        return out, True


class ActionAgent:
    name = "Action Agent"

    def run(self, level: str, pb: Dict[str, Any], hits: List[Hit], ctx: PaymentContext, lang: str) -> List[Dict[str, Any]]:
        a = rules()["text"]["actions"]
        ids = {h.signal_id for h in hits}
        acts: List[Dict[str, Any]] = []
        shared = set(ctx.already_shared)

        def add(key: str, urgent: Optional[bool] = None, detail: Optional[str] = None) -> None:
            spec = a[key]
            u = spec["urgent"] if urgent is None else urgent
            acts.append({"key": key, "title": tr(spec["title"], lang),
                         "detail": detail if detail is not None else tr(spec["detail"], lang), "urgent": bool(u)})

        if "money" in shared:
            add("money")
        if shared & {"code", "password", "card"}:
            add("lock")
        if "ssn" in shared:
            add("identity")
        if "remote" in shared:
            add("device")

        if level in ("High", "Critical"):
            add("stop", urgent=not shared)
            add("verify", detail=tr(pb["verify"], lang))
            if pb["id"] == "family_emergency" or "secrecy" in ids:
                add("tell")
        elif level == "Medium":
            add("pause", detail=tr(a["pause"]["detail"], lang) + tr(pb["verify"], lang))
        else:
            add("alert")

        if level != "Low":
            add("ftc")
            if "suspicious_link" in ids or pb["id"] == "delivery_toll":
                add("spam_text")
            if pb["id"] in ("investment_romance", "tech_support") or "crypto" in ids:
                add("ic3")
            if pb["id"] == "investment_romance" or "crypto" in ids:
                add("dfpi")
        return acts


class GuardianAgent:
    name = "Trusted Circle Agent"

    def run(self, level: str, pb: Dict[str, Any], hits: List[Hit], ctx: PaymentContext, lang: str) -> Optional[str]:
        if level not in ("High", "Critical"):
            return None
        t = rules()["text"]
        top = [h.label if lang in ("zh", "ko") else h.label.lower() for h in sorted(hits, key=lambda h: -h.weight)[:2]]
        money_ids = {"gift_card", "crypto", "p2p_wire", "safe_account", "overpayment", "upfront_fee"}
        ask_key = "money" if ctx.method != "none" or ({h.signal_id for h in hits} & money_ids) else "info"
        reasons = tr(t["joiner"], lang).join(top)
        pb_name = tr(pb["name"], lang) if lang in ("zh", "ko") else tr(pb["name"], lang).lower()
        lvl = tr(t["levels"][level], lang)
        return tr(t["trusted"], lang).format(ask=tr(t["ask"][ask_key], lang), level=lvl if lang in ("zh", "ko") else lvl.upper(),
                                             pb=pb_name, reasons=reasons)


class CaseAgent:
    name = "Case Agent"

    def run(self, text: str, score: int, level: str, pb: Dict[str, Any], hits: List[Hit], ctx: PaymentContext,
            lang: str) -> Dict[str, Any]:
        t = rules()["text"]
        actions = [t["bank_action"][level]]
        if ctx.elder and level in ("High", "Critical"):
            actions.append(t["elder_flag"])
        case_id = "PG-" + hashlib.sha256(text.encode("utf-8")).hexdigest()[:10].upper()
        return {
            "case_id": case_id,
            "created_utc": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
            "risk_score": score,
            "risk_level": level,
            "language": lang,
            "typology": tr(pb["name"], "en"),
            "signals": [h.signal_id for h in hits],
            "payment_context": {
                "method": ctx.method, "amount": ctx.amount, "new_payee": ctx.new_payee,
                "inbound_contact": ctx.they_contacted_me, "already_shared": ctx.already_shared,
                "member_65_plus": ctx.elder,
            },
            "recommended_bank_actions": actions,
            "message_excerpt_redacted": redact(text[:200]),
        }


# ------------------------------------------------------------------ orchestrator
class Orchestrator:
    """Plans which agents run, executes them, and records an auditable trace."""

    def __init__(self, llm: Optional[GraniteClient] = None) -> None:
        self.llm = llm or GraniteClient()

    def assess(self, text: str, ctx: Optional[PaymentContext] = None, lang: Optional[str] = None) -> Assessment:
        ctx = ctx or PaymentContext()
        clean = (text or "").strip()
        lang = lang if lang in LANGS else detect_language(clean)
        trace: List[TraceStep] = []
        granite_used = False

        def step(agent: str, action: str, outcome: str, t0: float, g: bool = False, skipped: bool = False) -> None:
            trace.append(TraceStep(agent, action, outcome, round((time.perf_counter() - t0) * 1000, 1), g, skipped))

        t = time.perf_counter()
        n_links = len(re.findall(r"https?://|www\.", clean, re.I))
        step("Intake Agent", "Normalize message + detect language",
             f"{len(clean)} chars, {n_links} link(s), language: {lang}", t)

        t = time.perf_counter()
        hits, granite_type, g = SignalAgent().run(clean, lang, self.llm)
        granite_used |= g
        n_g = sum(1 for h in hits if h.source == "granite")
        step("Signal Agent", "Scan 15 multilingual red-flag rules + link check" + (" + Granite review" if g else ""),
             f"{len(hits)} red flag(s)" + (f" ({n_g} added by Granite)" if n_g else ""), t, g)

        t = time.perf_counter()
        cpts, cnotes = ContextAgent().run(ctx, lang)
        step("Transaction Context Agent", "Score payment context", f"+{cpts} context points", t)

        t = time.perf_counter()
        score, floor_reasons = RiskAgent().run(hits, cpts, ctx)
        level = level_for(score)
        step("Risk Agent", "Combine signals + apply safety floors",
             f"{score}/100 → {level}" + (f"; floor: {floor_reasons[-1]}" if floor_reasons else ""), t)

        t = time.perf_counter()
        pb = TypologyAgent().run(clean, hits, granite_type)
        step("Typology Agent", "Match scam playbook", tr(pb["name"], "en"), t, bool(granite_type))

        t = time.perf_counter()
        explanation, g = CoachAgent().run(score, level, pb, hits, lang, self.llm)
        granite_used |= g
        step("Coach Agent", "Explain in plain language", "Granite explanation" if g else "Template explanation", t, g)

        t = time.perf_counter()
        actions = ActionAgent().run(level, pb, hits, ctx, lang)
        step("Action Agent", "Build next-step plan",
             f"{len(actions)} step(s), {sum(a['urgent'] for a in actions)} urgent", t)

        t = time.perf_counter()
        msg = GuardianAgent().run(level, pb, hits, ctx, lang)
        step("Trusted Circle Agent", "Draft message to a trusted person",
             "Draft ready" if msg else "Skipped (risk below High)", t, skipped=not msg)

        t = time.perf_counter()
        case = CaseAgent().run(clean, score, level, pb, hits, ctx, lang)
        step("Case Agent", "Create redacted case note for bank fraud team",
             "Bank action: " + case["recommended_bank_actions"][0].split(";")[0], t)

        return Assessment(score, level, tr(rules()["text"]["levels"][level], lang), lang, pb["id"],
                          tr(pb["name"], lang), hits, cnotes, explanation, actions, msg, case, trace,
                          floor_reasons, granite_used, self.llm.label, cpts)
