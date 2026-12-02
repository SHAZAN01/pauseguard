"""Scam playbooks (typologies), loaded from rules/rules.json.

Guidance is based on public consumer-protection advice (FTC, FBI IC3, California DFPI).
See data/sources.md.
"""

from __future__ import annotations

from typing import Any, Dict, List

from .rules import rules


def playbooks() -> List[Dict[str, Any]]:
    return rules()["playbooks"]


def playbook(pid: str) -> Dict[str, Any]:
    for p in playbooks():
        if p["id"] == pid:
            return p
    return rules()["unknown"]


def unknown() -> Dict[str, Any]:
    return rules()["unknown"]
