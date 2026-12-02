"""Loads the shared multilingual rulebook (rules/rules.json).

The SAME file drives the browser engine (assets/js/engine.js) and this Python
engine, so the website and the tests always agree. tests/test_parity.py proves it.
"""

from __future__ import annotations

import json
import re
from functools import lru_cache
from pathlib import Path
from typing import Any, Dict, List, Pattern

RULES_PATH = Path(__file__).resolve().parent.parent / "rules" / "rules.json"
# ASCII mode makes \b and \w behave exactly like JavaScript regular expressions.
FLAGS = re.IGNORECASE | re.DOTALL | re.ASCII


@lru_cache(maxsize=1)
def rules() -> Dict[str, Any]:
    return json.loads(RULES_PATH.read_text(encoding="utf-8"))


@lru_cache(maxsize=None)
def compiled(pattern: str) -> Pattern[str]:
    return re.compile(pattern, FLAGS)


def compiled_signals() -> List[Dict[str, Any]]:
    out = []
    for s in rules()["signals"]:
        out.append({**s, "regex": [compiled(p) for p in s["patterns"]]})
    return out


def tr(obj: Any, lang: str) -> str:
    """Pick the string for a language from a {"en":..,"es":..,"zh":..} dict."""
    if isinstance(obj, dict):
        return obj.get(lang) or obj.get("en", "")
    return obj
