"""
分析服务：校验 + Mock/LLM 分析。
"""

from typing import Any

from pycore.core.logger import get_logger
from src.core.config import get_llm_mode, settings
from src.integrations.deepseek import DeepSeekError, analyze_with_llm
from src.mock.analyze_mock import mock_analyze_response
from src.models.schemas import DISCLAIMER, VALID_BOSS_PERSONALITIES, VALID_CULTURES
from src.services.validator import validate_conversation

logger = get_logger()


class AnalyzeValidationError(Exception):
    """参数校验错误（HTTP 400）。"""

    def __init__(self, message: str) -> None:
        self.message = message
        super().__init__(message)


class LLMUnavailableError(Exception):
    """LLM 不可用（HTTP 503）。"""


class LLMServiceError(Exception):
    """LLM 调用失败（HTTP 500）。"""


REFUSAL_CODE_MAP = {
    "not_conversation": 42201,
    "abusive": 42202,
    "illegal": 42203,
}


def refusal_http_code(reason_code: str) -> int:
    return REFUSAL_CODE_MAP.get(reason_code, 42201)


def validate_request_fields(request: dict[str, Any]) -> None:
    """校验业务字段（Pydantic 之外的规则）。"""
    culture = request.get("company_culture")
    if culture not in VALID_CULTURES:
        raise AnalyzeValidationError("company_culture 无效")

    personality = request.get("boss_personality", "unknown")
    if personality not in VALID_BOSS_PERSONALITIES:
        raise AnalyzeValidationError("boss_personality 无效")

    conversation = request.get("conversation", "")
    if len(conversation) > 1000:
        raise AnalyzeValidationError("conversation 超过 1000 字符")

    user_focus = request.get("user_focus")
    if user_focus and len(user_focus) > 500:
        raise AnalyzeValidationError("user_focus 超过 500 字符")


def _normalize_analyze_result(
    raw: dict[str, Any], request: dict[str, Any]
) -> dict[str, Any]:
    """规范化 LLM/Mock 结果为 AnalyzeResult 形状。"""
    user_focus = str(request.get("user_focus") or "").strip()
    focus_answer: str | None = None
    if user_focus:
        answer = str(raw.get("focus_answer") or "").strip()
        focus_answer = answer or None

    return {
        "refused": False,
        "risk_level": raw.get("risk_level", "medium"),
        "risk_reason": raw.get("risk_reason", ""),
        "focus_answer": focus_answer,
        "literal_translation": raw.get("literal_translation", ""),
        "potential_meanings": list(raw.get("potential_meanings") or [])[:5],
        "suggested_reply": raw.get("suggested_reply", ""),
        "not_suggested_replies": list(raw.get("not_suggested_replies") or [])[:3],
        "follow_up_questions": list(raw.get("follow_up_questions") or [])[:3],
        "disclaimer": DISCLAIMER,
    }


async def analyze_conversation(request: dict[str, Any]) -> dict[str, Any]:
    """
    分析对话，返回 AnalyzeResult 或 RefusalResult 字典。
    """
    validate_request_fields(request)

    conversation = request.get("conversation", "")
    ok, reason_code, message = validate_conversation(conversation)
    if not ok:
        if reason_code == "empty":
            raise AnalyzeValidationError(message or "conversation 不能为空")
        return {
            "refused": True,
            "reason_code": reason_code or "not_conversation",
            "message": message or "无法分析",
        }

    if get_llm_mode() == "mock":
        return mock_analyze_response(request)

    try:
        raw = await analyze_with_llm(request)
        return _normalize_analyze_result(raw, request)
    except DeepSeekError as exc:
        logger.warning("LLM analyze failed", detail=str(exc))
        if settings.llm_mock:
            return mock_analyze_response(request)
        raise LLMServiceError("LLM 调用失败") from exc
