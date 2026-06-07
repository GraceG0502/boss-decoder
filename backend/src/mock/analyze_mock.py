"""
Mock 分析响应（LLM_MOCK 或无 Key 时降级）。

字段对齐 docs/api-contracts.md 与 frontend/src/mocks/analyze.ts。
"""

from typing import Any

from src.models.schemas import DISCLAIMER
from src.services.validator import validate_conversation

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

CULTURE_LABELS: dict[str, str] = {
    "wolf": "狼性文化",
    "gentle": "温和协作",
    "bureaucratic": "体制官僚",
    "startup": "创业扁平",
    "foreign": "外企规范",
    "traditional": "传统家族/民企",
    "internet": "互联网大厂",
    "unknown": "不太确定",
}


def mock_analyze_response(request: dict[str, Any]) -> dict[str, Any]:
    """生成 Mock 分析结果或拒答。"""
    conversation = request.get("conversation", "")
    ok, reason_code, message = validate_conversation(conversation)
    if not ok:
        return {
            "refused": True,
            "reason_code": reason_code or "not_conversation",
            "message": message or "无法分析",
        }

    culture = CULTURE_LABELS.get(request.get("company_culture", "unknown"), "不太确定")
    personality = BOSS_PERSONALITY_LABELS.get(
        request.get("boss_personality", "unknown"), "不太确定"
    )
    user_focus = str(request.get("user_focus") or "").strip()
    focus_answer: str | None = None
    if user_focus:
        focus_answer = (
            f"针对「{user_focus}」：单从这段文字无法给出确定结论，但老板的模糊指令"
            "或许在试探你的主动性；建议你先用澄清式回复确认方向，再结合后续反馈判断。"
        )
    focus_question = (
        f"关于你提到的「{user_focus}」，是否有需要我特别留意的信号？"
        if user_focus
        else ""
    )

    follow_up_questions = [
        "您希望我优先确认的是大方向还是细节？",
        "有没有需要对齐的时间节点或参考标准？",
        focus_question if focus_question else "目前是否有需要我重点关注的优先级？",
    ]
    follow_up_questions = [q for q in follow_up_questions if q]

    return {
        "refused": False,
        "risk_level": "medium",
        "risk_reason": (
            f"对话中存在模糊指令，可能涉及主动性试探；在「{culture}」语境下"
            f"且老板性格偏「{personality}」时，需留意是否被期待自行补齐判断。"
        ),
        "focus_answer": focus_answer,
        "literal_translation": "老板没有给出明确修改点，而是把判断和推进的责任转回给你。",
        "potential_meanings": [
            "可能希望你先输出自己的理解和方案，减少来回确认",
            "或许当前不便细聊，想先看你的思路是否对齐",
            f"在「{culture}」环境下，也可能是在考察责任心与推进能力",
        ],
        "suggested_reply": (
            "收到。我先按现有信息整理一版思路，把关键假设和待确认点列清楚，"
            "今晚前发您过目。您看这样可以吗？"
        ),
        "not_suggested_replies": [
            "「那具体改哪里？」——可能显得缺乏主观判断",
            "只回复「好的」不再跟进——或许会被认为不够主动",
            "直接推回给老板决策——在部分文化中风险较高",
        ],
        "follow_up_questions": follow_up_questions,
        "disclaimer": DISCLAIMER,
    }
