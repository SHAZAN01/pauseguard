"""Red-flag detection (Signal Agent rules) driven by rules/rules.json."""

from __future__ import annotations

import re
from dataclasses import dataclass
from typing import List, Optional, Tuple

from .rules import compiled, compiled_signals, rules, tr


@dataclass
class Hit:
    signal_id: str
    label: str
    weight: int
    why: str
    evidence: str
    span: Optional[Tuple[int, int]] = None
    source: str = "rule"  # "rule" or "granite"


def _negated(text: str, start: int) -> bool:
    """True if the match sits in a sentence like 'we will never ask for your PIN' / '我们绝不会要求密码'."""
    window = text[max(0, start - 60):start]
    return bool(compiled(rules()["negation"]).search(window))


def scan_links(text: str, lang: str = "en") -> List[Hit]:
    cfg = rules()["link"]
    hits: List[Hit] = []
    for m in compiled(cfg["url_pattern"]).finditer(text):
        url = re.sub(r"[.,);]+$", "", m.group(0))
        low = url.lower()
        reasons = []
        if any(s in low for s in cfg["shorteners"]):
            reasons.append("shortener")
        host = re.sub(r"^https?://", "", low).split("/")[0]
        if any(host.endswith(t) for t in cfg["risky_tlds"]):
            reasons.append("tld")
        if host.count("-") >= 2 or (host.count("-") >= 1 and any(w in host for w in cfg["lookalike_words"])):
            reasons.append("lookalike")
        if re.match(r"^\d{1,3}(?:\.\d{1,3}){3}", host):
            reasons.append("ip")
        if low.startswith("http://"):
            reasons.append("http")
        if reasons:
            sep = "；" if lang == "zh" else "; "
            why = (tr(cfg["intro"], lang) + " " + sep.join(tr(cfg["reasons"][r], lang) for r in reasons) + ". "
                   + tr(cfg["outro"], lang))
            hits.append(Hit("suspicious_link", tr(cfg["label"], lang), 20 if len(reasons) == 1 else 28, why, url,
                            (m.start(), m.start() + len(url))))
    return hits


def scan(text: str, lang: str = "en") -> List[Hit]:
    """Run every rule. One Hit per signal (first evidence), then link hits."""
    hits: List[Hit] = []
    for sig in compiled_signals():
        found = None
        for rx in sig["regex"]:
            for m in rx.finditer(text):
                if sig["negatable"] and _negated(text, m.start()):
                    continue
                found = m
                break
            if found:
                break
        if found:
            hits.append(Hit(sig["id"], tr(sig["label"], lang), sig["weight"], tr(sig["why"], lang), found.group(0),
                            (found.start(), found.end())))
    hits.extend(scan_links(text, lang))
    return hits


def all_spans(text: str) -> List[Tuple[int, int]]:
    """Every matching span (for highlighting), skipping negated ones, merged."""
    spans: List[Tuple[int, int]] = []
    for sig in compiled_signals():
        for rx in sig["regex"]:
            for m in rx.finditer(text):
                if sig["negatable"] and _negated(text, m.start()):
                    continue
                if 0 < m.end() - m.start() <= 120:
                    spans.append((m.start(), m.end()))
    spans += [h.span for h in scan_links(text) if h.span]
    spans.sort()
    merged: List[Tuple[int, int]] = []
    for s, e in spans:
        if merged and s <= merged[-1][1]:
            merged[-1] = (merged[-1][0], max(merged[-1][1], e))
        else:
            merged.append((s, e))
    return merged
