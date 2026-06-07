"""POST /api/v1/analyze 集成测试。"""

import pytest
from httpx import AsyncClient

SAMPLE_CONVERSATION = (
    "老板：这个需求你先再看看吧\n我：好的，哪里需要调整吗？\n老板：你自己先判断一下"
)


@pytest.mark.asyncio
async def test_analyze_success(client: AsyncClient) -> None:
    response = await client.post(
        "/api/v1/analyze",
        json={
            "department": "产品部",
            "position": "经理",
            "company_culture": "internet",
            "boss_personality": "delegating",
            "conversation": SAMPLE_CONVERSATION,
            "user_focus": "老板是不是不满意？",
        },
    )
    assert response.status_code == 200
    body = response.json()
    assert body["code"] == 200
    data = body["data"]
    assert data["refused"] is False
    assert data["risk_level"] in ("low", "medium", "high")
    assert data.get("focus_answer")
    assert data["disclaimer"] == "基于文本的沟通辅助分析，非读心，非对真实想法的准确判断。"


@pytest.mark.asyncio
async def test_analyze_refusal_not_conversation(client: AsyncClient) -> None:
    response = await client.post(
        "/api/v1/analyze",
        json={
            "department": None,
            "position": None,
            "company_culture": "unknown",
            "conversation": "测试",
            "user_focus": None,
        },
    )
    assert response.status_code == 422
    body = response.json()
    assert body["code"] == 42201
    assert body["data"]["refused"] is True
    assert body["data"]["reason_code"] == "not_conversation"


@pytest.mark.asyncio
async def test_analyze_refusal_abusive(client: AsyncClient) -> None:
    response = await client.post(
        "/api/v1/analyze",
        json={
            "department": None,
            "position": None,
            "company_culture": "unknown",
            "conversation": "老板：滚",
            "user_focus": None,
        },
    )
    assert response.status_code == 422
    body = response.json()
    assert body["code"] == 42202
    assert body["data"]["reason_code"] == "abusive"


@pytest.mark.asyncio
async def test_analyze_empty_conversation(client: AsyncClient) -> None:
    response = await client.post(
        "/api/v1/analyze",
        json={
            "department": None,
            "position": None,
            "company_culture": "unknown",
            "conversation": "",
            "user_focus": None,
        },
    )
    assert response.status_code == 400
    assert response.json()["code"] == 40001


@pytest.mark.asyncio
async def test_analyze_invalid_culture(client: AsyncClient) -> None:
    response = await client.post(
        "/api/v1/analyze",
        json={
            "department": None,
            "position": None,
            "company_culture": "invalid",
            "conversation": SAMPLE_CONVERSATION,
            "user_focus": None,
        },
    )
    assert response.status_code == 400
    assert "company_culture" in response.json()["message"]
