"""健康检查端点测试。"""

import pytest
from httpx import AsyncClient


@pytest.mark.asyncio
async def test_health_check(client: AsyncClient) -> None:
    """GET /health 返回 200 且含 status、version、llm_mode。"""
    response = await client.get("/health")
    assert response.status_code == 200

    body = response.json()
    assert body["code"] == 200
    assert body["message"] == "success"
    assert body["data"]["status"] == "ok"
    assert body["data"]["version"] == "1.0.0"
    assert body["data"]["llm_mode"] in ("mock", "live")


@pytest.mark.asyncio
async def test_health_llm_mode_matches_config(client: AsyncClient) -> None:
    """llm_mode 与当前配置一致。"""
    from src.core.config import get_llm_mode

    response = await client.get("/health")
    assert response.json()["data"]["llm_mode"] == get_llm_mode()
