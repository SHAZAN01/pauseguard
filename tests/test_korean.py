"""Korean language tests for PauseGuard. Run with:  python -m pytest tests/test_korean.py -v"""

import json
from pathlib import Path

import pytest

from pauseguard import GraniteClient, Orchestrator, PaymentContext
from pauseguard.agents import detect_language
from pauseguard.signals import scan


class FakeGranite:
    available = False

    def chat_json(self, *a, **kw):
        return None

    def chat(self, *a, **kw):
        return None

    @property
    def label(self):
        return "Rules mode"


@pytest.fixture(scope="module")
def orch():
    return Orchestrator(GraniteClient(force_offline=True))


def _msg(msg_id):
    data = json.loads((Path(__file__).parent.parent / "data" / "sample_messages.json").read_text(encoding="utf-8"))
    return next(m for m in data if m["id"] == msg_id)


# ---- language detection ----

def test_hangul_detected_as_ko():
    assert detect_language("검찰청 사칭 사기입니다") == "ko"


def test_hangul_not_confused_with_chinese():
    assert detect_language("안전계좌로 이체하세요") == "ko"
    assert detect_language("请立即转账到安全账户") == "zh"


# ---- scam message scoring ----

def test_ko_scam_K01_is_high_or_critical(orch):
    m = _msg("K01")
    ctx = PaymentContext(**{k: v for k, v in m.get("context", {}).items()})
    a = orch.assess(m["text"], ctx, lang="ko")
    assert a.level in ("High", "Critical"), f"K01 scored {a.score} → {a.level}"


def test_ko_scam_K01_lang_is_ko(orch):
    m = _msg("K01")
    a = orch.assess(m["text"], lang=None)  # auto-detect
    assert a.lang == "ko"


def test_ko_scam_K02_credentials_flagged(orch):
    m = _msg("K02")
    ctx = PaymentContext(**{k: v for k, v in m.get("context", {}).items()})
    a = orch.assess(m["text"], ctx, lang="ko")
    signal_ids = {h.signal_id for h in a.hits}
    assert "credentials" in signal_ids, f"credentials not found; got {signal_ids}"
    assert a.level in ("High", "Critical")


def test_ko_scam_K03_safe_account_critical(orch):
    m = _msg("K03")
    ctx = PaymentContext(**{k: v for k, v in m.get("context", {}).items()})
    a = orch.assess(m["text"], ctx, lang="ko")
    assert a.level == "Critical", f"K03 scored {a.score} → {a.level}"


def test_ko_scam_K04_family_emergency_flagged(orch):
    m = _msg("K04")
    ctx = PaymentContext(**{k: v for k, v in m.get("context", {}).items()})
    a = orch.assess(m["text"], ctx, lang="ko")
    assert a.level in ("High", "Critical")
    signal_ids = {h.signal_id for h in a.hits}
    assert "family_emergency" in signal_ids or "gift_card" in signal_ids


# ---- legit message scoring ----

def test_ko_legit_K05_is_low(orch):
    m = _msg("K05")
    a = orch.assess(m["text"], lang="ko")
    assert a.level == "Low", f"K05 scored {a.score} → {a.level}"


def test_ko_legit_K06_is_low(orch):
    m = _msg("K06")
    a = orch.assess(m["text"], lang="ko")
    assert a.level == "Low", f"K06 scored {a.score} → {a.level}"


# ---- explanation is in Korean ----

def test_ko_explanation_contains_hangul(orch):
    m = _msg("K01")
    ctx = PaymentContext(**{k: v for k, v in m.get("context", {}).items()})
    a = orch.assess(m["text"], ctx, lang="ko")
    import re
    assert re.search(r"[가-힯]", a.explanation), "Explanation has no Hangul characters"
