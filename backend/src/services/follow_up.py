"""
追问服务：校验 + Mock/LLM 生成回答。
"""

from typing import Any

from pycore.core.logger import get_logger
from src.core.config import get_llm_mode, settings
from src.integrations.deepseek import DeepSeekError, follow_up_with_llm
from src.mock.follow_up_mock import mock_follow_up_response

logger = get_logger()

MAX_ROUNDS = 3


class FollowUpValidationError(Exception):
    """参数校验错误（HTTP 400）。"""

    def __init__(self, message: str) -> None:
        self.message = message
        super().__init__(message)


class LLMServiceError(Exception):
    """LLM 调用失败（HTTP 500）。"""


def _normalize_follow_up_result(raw: dict[str, Any], round_num: int) -> dict[str, Any]:
    """规范化 LLM/Mock 结果为 FollowUpResponse 形状。"""
    updated = raw.get("updated_follow_up_questions")
    if updated is not None:
        updated = list(updated)[:3]

    return {
        "answer": str(raw.get("answer", "")),
        "updated_follow_up_questions": updated,
        "round": round_num,
        "max_rounds": MAX_ROUNDS,
    }


def validate_follow_up_request(request: dict[str, Any]) -> None:
    """校验追问业务字段。"""
    question = str(request.get("question", "")).strip()
    if not question:
        raise FollowUpValidationError("question 不能为空")

    if len(question) > 200:
        raise FollowUpValidationError("question 超过 200 字符")

    round_num = request.get("round")
    if not isinstance(round_num, int) or round_num < 1:
        raise FollowUpValidationError("round 无效")

    if round_num > MAX_ROUNDS:
        raise FollowUpValidationError("追问次数已达上限（3 轮）")

    context = request.get("analysis_context") or {}
    result = context.get("result") or {}
    if result.get("refused"):
        raise FollowUpValidationError("拒答结果不支持追问")


async def follow_up_analysis(request: dict[str, Any]) -> dict[str, Any]:
    """处理追问，返回 FollowUpResponse 字典。"""
    validate_follow_up_request(request)

    question = str(request.get("question", "")).strip()
    round_num = int(request.get("round", 1))
    payload = {**request, "question": question}

    if get_llm_mode() == "mock":
        return mock_follow_up_response(payload)

    try:
        raw = await follow_up_with_llm(payload)
        return _normalize_follow_up_result(raw, round_num)
    except DeepSeekError as exc:
        logger.warning("LLM follow-up failed", detail=str(exc))
        if settings.llm_mock:
            return mock_follow_up_response(payload)
        raise LLMServiceError("LLM 调用失败") from exc
