"""
DeepSeek LLM 客户端（httpx，trust_env=False）。
"""

import json
from typing import Any

import httpx

from pycore.core.logger import get_logger
from src.core.config import settings

logger = get_logger()

ANALYZE_SYSTEM_PROMPT = """你是职场沟通分析助手。根据对方粘贴的与老板的聊天记录及工作背景，输出严格 JSON 对象（不要 markdown 代码块），字段：
- risk_level: "low" | "medium" | "high"
- risk_reason: string
- focus_answer: string | null — 当「你的关注点」不是「无」时，直接回应该问题，用「你」称呼；无关注点时 null
- literal_translation: string
- potential_meanings: string[]，1-5 条
- suggested_reply: string
- not_suggested_replies: string[]，1-3 条
- follow_up_questions: string[]，0-3 条

硬性规则：
1. 禁止读心，须用「可能」「或许」等措辞。
2. 所有面向读者的文案（risk_reason、focus_answer、literal_translation、potential_meanings、not_suggested_replies 等）一律用第二人称「你」称呼对方，禁止使用「用户」。
3. focus_answer 须紧扣「你的关注点」作答，不得泛泛而谈或忽略该问题。
4. suggested_reply、follow_up_questions 是可直接复制发给老板的话，用「我」自称、对老板用「您」。"""


class DeepSeekError(Exception):
    """DeepSeek API 调用失败。"""


async def chat_completion_json(system: str, user: str) -> dict[str, Any]:
    """调用 DeepSeek Chat Completions 并解析 JSON 响应。"""
    api_key = settings.deepseek_api_key.strip()
    if not api_key:
        raise DeepSeekError("DEEPSEEK_API_KEY not configured")

    url = f"{settings.deepseek_base_url.rstrip('/')}/chat/completions"
    payload = {
        "model": settings.deepseek_model,
        "messages": [
            {"role": "system", "content": system},
            {"role": "user", "content": user},
        ],
        "response_format": {"type": "json_object"},
        "temperature": 0.4,
    }
    headers = {
        "Authorization": f"Bearer {api_key}",
        "Content-Type": "application/json",
    }

    async with httpx.AsyncClient(trust_env=False, timeout=60.0) as client:
        try:
            response = await client.post(url, json=payload, headers=headers)
            response.raise_for_status()
        except httpx.HTTPError as exc:
            logger.error("DeepSeek request failed", detail=str(exc))
            raise DeepSeekError("DeepSeek API request failed") from exc

    try:
        body = response.json()
        content = body["choices"][0]["message"]["content"]
        parsed = json.loads(content)
        if not isinstance(parsed, dict):
            raise DeepSeekError("LLM response is not a JSON object")
        return parsed
    except (KeyError, IndexError, json.JSONDecodeError) as exc:
        logger.error("DeepSeek response parse failed", detail=str(exc))
        raise DeepSeekError("Failed to parse LLM JSON response") from exc


BOSS_PERSONALITY_LABELS: dict[str, str] = {
    "unknown": "不太确定",
    "direct": "直接果断",
    "reserved": "含蓄内敛",
    "detail": "细节控",
    "emotional": "情绪多变",
    "micromanage": "事无巨细",
    "delegating": "放权型",
    "diplomatic": "圆滑世故",
}


async def analyze_with_llm(request: dict[str, Any]) -> dict[str, Any]:
    """使用 DeepSeek 生成分析结果。"""
    culture = request.get("company_culture", "unknown")
    personality = BOSS_PERSONALITY_LABELS.get(
        request.get("boss_personality", "unknown"), "不太确定"
    )
    dept = request.get("department") or "未填"
    pos = request.get("position") or "未填"
    focus = request.get("user_focus") or "无"
    user_prompt = (
        f"部门：{dept}\n职位：{pos}\n公司文化：{culture}\n"
        f"老板性格（用户主观选择）：{personality}\n你的关注点：{focus}\n\n"
        f"聊天记录：\n{request.get('conversation', '')}"
    )
    return await chat_completion_json(ANALYZE_SYSTEM_PROMPT, user_prompt)


FOLLOW_UP_SYSTEM_PROMPT = """你是职场沟通分析助手。对方基于已有分析结果继续追问。
输出严格 JSON 对象（不要 markdown 代码块），字段：
- answer: string，针对追问的务实回答，不做读心
- updated_follow_up_questions: string[] | null，可选更新后的可追问问题（0-3 条），无更新则 null

硬性规则：
1. answer 须用第二人称「你」称呼对方，禁止使用「用户」。
2. updated_follow_up_questions 若提供，须为可直接发给老板的话，用「我」自称、对老板用「您」。"""


async def follow_up_with_llm(request: dict[str, Any]) -> dict[str, Any]:
    """使用 DeepSeek 生成追问回答。"""
    context = request.get("analysis_context") or {}
    analyze_request = context.get("request") or {}
    analyze_result = context.get("result") or {}

    culture = analyze_request.get("company_culture", "unknown")
    personality = BOSS_PERSONALITY_LABELS.get(
        analyze_request.get("boss_personality", "unknown"), "不太确定"
    )
    dept = analyze_request.get("department") or "未填"
    pos = analyze_request.get("position") or "未填"
    focus = analyze_request.get("user_focus") or "无"
    question = request.get("question", "")
    round_num = request.get("round", 1)

    user_prompt = (
        f"部门：{dept}\n职位：{pos}\n公司文化：{culture}\n"
        f"老板性格（用户主观选择）：{personality}\n你的关注点：{focus}\n\n"
        f"聊天记录：\n{analyze_request.get('conversation', '')}\n\n"
        f"已有分析摘要：\n"
        f"- 风险等级：{analyze_result.get('risk_level')}\n"
        f"- 风险原因：{analyze_result.get('risk_reason')}\n"
        f"- 直白翻译：{analyze_result.get('literal_translation')}\n"
        f"- 建议回复：{analyze_result.get('suggested_reply')}\n\n"
        f"你的追问（第 {round_num} 轮）：{question}"
    )
    return await chat_completion_json(FOLLOW_UP_SYSTEM_PROMPT, user_prompt)
