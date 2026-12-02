"""The website engine (JavaScript) and the Python engine must give identical results.

Runs scripts/parity.mjs with Node and compares every message in every dataset:
score, level, language, scam type, red flags, action plan, trusted-contact message,
explanation text and highlighted spans. Skipped automatically if Node.js is not installed.
"""

import json
import shutil
import subprocess
from pathlib import Path

import pytest

from pauseguard import GraniteClient, Orchestrator, PaymentContext
from pauseguard.evaluate import DATASETS, load
from pauseguard.signals import all_spans

ROOT = Path(__file__).resolve().parent.parent


@pytest.mark.skipif(shutil.which("node") is None, reason="Node.js not installed")
def test_js_and_python_engines_agree():
    js = json.loads(subprocess.run(["node", "scripts/parity.mjs"], cwd=ROOT, capture_output=True,
                                   text=True, check=True, encoding="utf-8").stdout)
    js_by_id = {r["id"]: r for r in js}
    orch = Orchestrator(GraniteClient(force_offline=True))
    checked = 0
    for name in DATASETS:
        for m in load(name):
            a = orch.assess(m["text"], PaymentContext(**m.get("context", {})), m.get("lang"))
            j = js_by_id[m["id"]]
            py = {"score": a.score, "level": a.level, "context_score": a.context_score, "lang": a.lang, "playbook": a.playbook_id,
                  "signals": [h.signal_id for h in a.hits], "actions": [x["key"] for x in a.actions],
                  "trusted": a.trusted_message, "explanation": a.explanation,
                  "spans": [list(s) for s in all_spans(m["text"])]}
            for key, value in py.items():
                assert j[key] == value, f"{m['id']} differs on {key}: JS={j[key]!r} PY={value!r}"
            checked += 1
    assert checked == len(js)
