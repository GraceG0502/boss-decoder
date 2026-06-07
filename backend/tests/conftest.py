"""Pytest fixtures。"""

from collections.abc import AsyncGenerator
from unittest.mock import patch

import pytest
from httpx import ASGITransport, AsyncClient
from src.main import app


@pytest.fixture(autouse=True)
def force_mock_llm_mode(request: pytest.FixtureRequest):
    """单元/集成测试默认走 Mock LLM，避免依赖外网与真实 Key。"""
    if request.node.get_closest_marker("live_llm"):
        yield
        return
    with (
        patch("src.services.analyze.get_llm_mode", return_value="mock"),
        patch("src.services.follow_up.get_llm_mode", return_value="mock"),
    ):
        yield


@pytest.fixture
async def client() -> AsyncGenerator[AsyncClient, None]:
    """ASGI 测试客户端。"""
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as ac:
        yield ac
