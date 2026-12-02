"""Measure PauseGuard on labeled synthetic message sets.

Datasets (all synthetic, written by the team, no personal data):
  dev       data/sample_messages.json   used while building the rules
  holdout1  data/holdout_messages.json  first unseen test; its misses guided rule fixes
  holdout2  data/holdout2_messages.json written BEFORE the fixes and never tuned on (the honest test)
  multilingual data/holdout_ml_messages.json Spanish + Chinese, written BEFORE the ES/ZH rules (blind)

Run:  python -m pauseguard.evaluate
"""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any, Dict, List, Optional

from .agents import Orchestrator, PaymentContext
from .llm import GraniteClient

DATA = Path(__file__).resolve().parent.parent / "data"
DATASETS = {
    "dev": "sample_messages.json",
    "holdout1": "holdout_messages.json",
    "holdout2": "holdout2_messages.json",
    "multilingual": "holdout_ml_messages.json",
}


def load(name: str) -> List[Dict[str, Any]]:
    return json.loads((DATA / DATASETS[name]).read_text(encoding="utf-8"))


def run(name: str, orchestrator: Optional[Orchestrator] = None) -> Dict[str, Any]:
    orch = orchestrator or Orchestrator(GraniteClient(force_offline=True))
    rows = []
    for m in load(name):
        a = orch.assess(m["text"], PaymentContext(**m.get("context", {})), m.get("lang"))
        rows.append({
            "id": m["id"], "lang": a.lang, "label": m["label"], "score": a.score, "level": a.level,
            "typology": a.playbook_id, "flags": len(a.hits),
        })
    scams = [r for r in rows if r["label"] == "scam"]
    legit = [r for r in rows if r["label"] == "legit"]
    hi = lambda r: r["level"] in ("High", "Critical")  # noqa: E731
    med = lambda r: r["level"] != "Low"  # noqa: E731
    tp = sum(hi(r) for r in scams)
    fp = sum(hi(r) for r in legit)
    return {
        "dataset": name,
        "n": len(rows),
        "scams": len(scams),
        "legit": len(legit),
        "recall_high": tp / len(scams) if scams else 0.0,
        "recall_any_warning": sum(med(r) for r in scams) / len(scams) if scams else 0.0,
        "precision_high": tp / (tp + fp) if (tp + fp) else 1.0,
        "false_alarm_rate": fp / len(legit) if legit else 0.0,
        "rows": rows,
    }


def main() -> None:
    for name in DATASETS:
        r = run(name)
        print(f"{name:12s} n={r['n']:2d}  scams caught (High+): {r['recall_high']:.0%}  "
              f"any warning: {r['recall_any_warning']:.0%}  precision: {r['precision_high']:.0%}  "
              f"false alarms: {r['false_alarm_rate']:.0%}")


if __name__ == "__main__":
    main()
