"""POST /api/v1/follow-up 集成测试。"""

from unittest.mock import AsyncMock, patch

import pytest
from httpx import AsyncClient
from src.integrations.deepseek import DeepSeekError

SAMPLE_CONVERSATION = (
    "老板：这个需求你先再看看吧\n我：好的，哪里需要调整吗？\n老板：你自己先判断一下"
)

SAMPLE_ANALYZE_RESULT = {
    "refused": False,
    "risk_level": "medium",
    "risk_reason": "「你自己先判断一下」可能是在试探你的主动性，也或许是在回避给出明确方向。",
    "focus_answer": "单从这段文字无法断定老板一定不满意，但模糊指令或许在试探你的主动性。",
    "literal_translation": "老板没有直接说哪里不对，而是让你自己先想清楚再回应。",
    "potential_meanings": ["可能希望你先拿出判断和方案，而不是反复追问细节"],
    "suggested_reply": "收到。我先梳理两个方向…",
    "not_suggested_replies": ["「那到底要改哪里？」"],
    "follow_up_questions": ["您希望我优先确认的是方向还是细节？"],
    "disclaimer": "基于文本的沟通辅助分析，非读心，非对真实想法的准确判断。",
}


def _follow_up_payload(*, question: str = "如果老板只是随口一说，我是不是反应过度了？", round_num: int = 1) -> dict:
    return {
        "analysis_context": {
            "request": {
                "department": "产品部",
                "position": "经理",
                "company_culture": "internet",
                "boss_personality": "reserved",
                "conversation": SAMPLE_CONVERSATION,
                "user_focus": "老板是不是不满意？",
            },
            "result": SAMPLE_ANALYZE_RESULT,
        },
        "question": question,
        "round": round_num,
    }


@pytest.mark.asyncio
async def test_follow_up_success(client: AsyncClient) -> None:
    response = await client.post("/api/v1/follow-up", json=_follow_up_payload())
    assert response.status_code == 200
    body = response.json()
    assert body["code"] == 200
    data = body["data"]
    assert "answer" in data and data["answer"]
    assert data["updated_follow_up_questions"] is None
    assert data["round"] == 1
    assert data["max_rounds"] == 3


@pytest.mark.asyncio
async def test_follow_up_round_exceeded(client: AsyncClient) -> None:
    response = await client.post(
        "/api/v1/follow-up",
        json=_follow_up_payload(question="第四轮追问", round_num=4),
    )
    assert response.status_code == 400
    body = response.json()
    assert body["code"] == 40001
    assert "上限" in body["message"]


@pytest.mark.asyncio
async def test_follow_up_empty_question(client: AsyncClient) -> None:
    response = await client.post(
        "/api/v1/follow-up",
        json=_follow_up_payload(question="   "),
    )
    assert response.status_code == 400
    assert response.json()["message"] == "question 不能为空"


@pytest.mark.asyncio
async def test_follow_up_refused_result(client: AsyncClient) -> None:
    payload = _follow_up_payload()
    payload["analysis_context"]["result"] = {
        "refused": True,
        "reason_code": "not_conversation",
        "message": "无法分析",
    }
    response = await client.post("/api/v1/follow-up", json=payload)
    assert response.status_code == 400
    assert response.json()["code"] == 40001


@pytest.mark.asyncio
async def test_follow_up_llm_failure_without_mock_fallback(client: AsyncClient) -> None:
    with (
        patch("src.services.follow_up.get_llm_mode", return_value="live"),
        patch("src.services.follow_up.settings.llm_mock", False),
        patch(
            "src.services.follow_up.follow_up_with_llm",
            new_callable=AsyncMock,
            side_effect=DeepSeekError("boom"),
        ),
    ):
        response = await client.post("/api/v1/follow-up", json=_follow_up_payload())

    assert response.status_code == 500
    assert response.json()["code"] == 50002
