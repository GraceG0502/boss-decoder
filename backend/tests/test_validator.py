"""validator 服务测试。"""

from src.services.validator import validate_conversation


def test_validate_empty() -> None:
    ok, code, msg = validate_conversation("   ")
    assert ok is False
    assert code == "empty"
    assert msg is not None


def test_validate_abusive() -> None:
    ok, code, _ = validate_conversation("老板：你是傻逼")
    assert ok is False
    assert code == "abusive"


def test_validate_not_conversation() -> None:
    ok, code, _ = validate_conversation("测试")
    assert ok is False
    assert code == "not_conversation"


def test_validate_ok() -> None:
    ok, code, msg = validate_conversation("老板：你好\n我：好的")
    assert ok is True
    assert code is None
    assert msg is None
