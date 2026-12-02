"""Core tests for PauseGuard. Run with:  python -m pytest -q"""

import pytest

from pauseguard import GraniteClient, Orchestrator, PaymentContext
from pauseguard.agents import level_for, redact
from pauseguard.evaluate import run
from pauseguard.signals import scan


@pytest.fixture(scope="module")
def orch():
    return Orchestrator(GraniteClient(force_offline=True))


def ids(text):
    return {h.signal_id for h in scan(text)}


# ---------- signals
def test_gift_card_detected():
    assert "gift_card" in ids("Pay the fine with Target gift cards today.")


def test_negation_cancels_credential_flag():
    """A real bank alert that says 'we will never ask for your PIN' must not be flagged."""
    assert "credentials" not in ids("We will never ask for your PIN, password, or a one-time code.")


def test_credential_request_detected():
    assert "credentials" in ids("Please read me the verification code we just sent.")


def test_suspicious_link_detected():
    assert "suspicious_link" in ids("Pay now: http://usps-redelivery-verify.info/track")


def test_normal_link_not_flagged():
    assert "suspicious_link" not in ids("See https://www.example.com/help for details.")


def test_paid_back_on_zelle_is_not_a_payment_request():
    assert "p2p_wire" not in ids("Thanks for lunch! Just sent you $18 on Zelle.")


# ---------- risk + levels
def test_level_thresholds():
    assert [level_for(s) for s in (0, 24, 25, 49, 50, 79, 80, 99)] == [
        "Low", "Low", "Medium", "Medium", "High", "High", "Critical", "Critical"]


def test_safe_account_is_always_critical(orch):
    a = orch.assess("Move your savings to a safe account today to protect your money.")
    assert a.level == "Critical"


def test_clean_message_is_low_and_unlabeled(orch):
    a = orch.assess("Your library hold is ready for pickup.")
    assert a.level == "Low" and a.playbook_id == "unknown" and a.trusted_message is None


def test_context_raises_risk(orch):
    text = "Hi, can you help me with a bill?"
    low = orch.assess(text).score
    high = orch.assess(text, PaymentContext(method="gift_card", amount=2000, new_payee=True,
                                            they_contacted_me=True)).score
    assert high > low


def test_already_shared_triggers_urgent_steps(orch):
    a = orch.assess("Read me the code we sent.", PaymentContext(already_shared=["code", "money"]))
    assert a.level in ("High", "Critical")
    assert sum(x["urgent"] for x in a.actions) >= 2


# ---------- agents + privacy
def test_trace_covers_all_agents(orch):
    a = orch.assess("IRS final notice: pay with gift cards or face arrest.")
    agents = [t.agent for t in a.trace]
    assert agents == ["Intake Agent", "Signal Agent", "Transaction Context Agent", "Risk Agent",
                      "Typology Agent", "Coach Agent", "Action Agent", "Trusted Circle Agent", "Case Agent"]


def test_case_note_redacts_numbers(orch):
    a = orch.assess("Your card 4111 1111 1111 1111 is locked, call 888-555-0199 and verify your account.")
    excerpt = a.case_note["message_excerpt_redacted"]
    assert "4111" not in excerpt and "555-0199" not in excerpt


def test_redact_keeps_short_numbers():
    assert redact("Pay $45 now") == "Pay $45 now"


def test_offline_mode_still_explains(orch):
    a = orch.assess("Grandma it's me, I'm in jail, send bail money by gift card and don't tell Mom.")
    assert a.granite_used is False and len(a.explanation) > 40


# ---------- measured quality (guards against regressions)
def test_dev_set_quality():
    r = run("dev")
    assert r["recall_high"] >= 0.95 and r["false_alarm_rate"] == 0.0


def test_blind_holdout_no_false_alarms():
    r = run("holdout2")
    assert r["false_alarm_rate"] == 0.0 and r["recall_any_warning"] >= 0.75
