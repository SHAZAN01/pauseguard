"""Prove the Granite guardrails: the model can escalate risk but never downplay it."""

from pauseguard import Orchestrator


class FakeGranite:
    """Stands in for IBM Granite so the guardrails can be tested without a model."""

    available = True
    label = "Fake Granite (test)"

    def __init__(self, flags=None, scam_type=None, explanation=""):
        self._flags = flags or []
        self._type = scam_type
        self._expl = explanation

    def chat_json(self, system, user):
        return {"flags": self._flags, "scam_type": self._type}

    def chat(self, system, user, json_mode=False, max_tokens=400):
        return self._expl


SCAM = "IRS final notice: there is a warrant for your arrest. Pay today with Google Play gift cards."


def test_granite_cannot_call_a_scam_safe():
    llm = FakeGranite(explanation="Good news, this message is safe and you can go ahead and pay.")
    a = Orchestrator(llm).assess(SCAM)
    assert a.level == "Critical"
    assert "safe and you can" not in a.explanation  # fell back to the template
    assert a.granite_used is True  # signal review still counted as Granite use


def test_granite_explanation_used_when_it_is_sound():
    text = "Stop. Do not pay with gift cards. The IRS never asks for gift cards. Hang up and look up the real number."
    a = Orchestrator(FakeGranite(explanation=text)).assess(SCAM)
    assert a.explanation == text


def test_granite_explanation_with_link_is_rejected():
    a = Orchestrator(FakeGranite(explanation="Please visit http://evil.example to check your account status now.")).assess(SCAM)
    assert "http" not in a.explanation


def test_granite_can_add_flags_but_only_from_taxonomy():
    msg = "Hello, I have an exciting opportunity for you."
    a = Orchestrator(FakeGranite(flags=["too_good", "made_up_flag"])).assess(msg)
    added = [h for h in a.hits if h.source == "granite"]
    assert [h.signal_id for h in added] == ["too_good"]


def test_granite_flags_only_raise_score():
    msg = "Hello, I have an exciting opportunity for you."
    from pauseguard import GraniteClient
    base = Orchestrator(GraniteClient(force_offline=True)).assess(msg).score
    boosted = Orchestrator(FakeGranite(flags=["too_good"])).assess(msg).score
    assert boosted >= base


def test_invalid_granite_scam_type_ignored():
    a = Orchestrator(FakeGranite(scam_type="not_a_type")).assess(SCAM)
    assert a.playbook_id == "government_impostor"
