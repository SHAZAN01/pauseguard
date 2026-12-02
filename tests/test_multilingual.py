"""California features: Spanish + Chinese support, consulate impostors, elder-abuse flag."""

import pytest

from pauseguard import GraniteClient, Orchestrator, PaymentContext
from pauseguard.agents import detect_language


@pytest.fixture(scope="module")
def orch():
    return Orchestrator(GraniteClient(force_offline=True))


def test_detects_languages():
    assert detect_language("我是公安局警官") == "zh"
    assert detect_language("Por favor pague hoy su cuenta del banco para que no la cierren") == "es"
    assert detect_language("Please pay your bill today") == "en"


def test_spanish_gift_card_scam_is_high_and_answered_in_spanish(orch):
    a = orch.assess("Aviso del IRS: tiene una orden de arresto. Pague hoy con tarjetas de regalo.")
    assert a.lang == "es" and a.level in ("High", "Critical")
    assert "El paso más seguro" in a.explanation
    assert a.trusted_message.startswith("Hola, soy yo")


def test_chinese_safe_account_scam_is_consulate_impostor(orch):
    a = orch.assess("我是公安局警官，你涉嫌洗钱，必须把存款转到安全账户，不要告诉家人。")
    assert a.lang == "zh" and a.level == "Critical" and a.playbook_id == "consulate_impostor"
    assert "最安全的下一步" in a.explanation


def test_chinese_negation_keeps_real_bank_alert_low(orch):
    a = orch.assess("Harborline银行：我们绝不会要求您提供密码或验证码。")
    assert a.level == "Low" and not a.hits


def test_output_language_can_be_forced(orch):
    a = orch.assess("Pay with gift cards today or the IRS will arrest you.", lang="zh")
    assert a.lang == "zh" and "礼品卡" in a.explanation


def test_elder_flag_adds_soc342_review(orch):
    text = "Move your savings to a safe account today. Don't tell anyone."
    young = orch.assess(text, PaymentContext(elder=False))
    elder = orch.assess(text, PaymentContext(elder=True))
    assert len(young.case_note["recommended_bank_actions"]) == 1
    assert "SOC 342" in elder.case_note["recommended_bank_actions"][1]
    assert young.score == elder.score  # age never changes the risk score (fairness)


def test_crypto_scam_points_californians_to_dfpi(orch):
    a = orch.assess("Guaranteed returns! Deposit USDT on our trading platform, 30% weekly profit.")
    assert any(x["key"] == "dfpi" for x in a.actions)
