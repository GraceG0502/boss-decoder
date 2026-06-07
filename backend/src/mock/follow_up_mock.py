"""
Mock 追问响应（LLM_MOCK 或无 Key 时降级）。

字段对齐 docs/api-contracts.md 与 frontend/src/mocks/followUp.ts。
"""

from typing import Any


def mock_follow_up_response(request: dict[str, Any]) -> dict[str, Any]:
    """生成 Mock 追问回答。"""
    question = request.get("question", "")
    round_num = int(request.get("round", 1))

    answer = (
        f"针对「{question}」：从现有文本看，尚无法确定单一结论。"
        "建议结合后续老板反馈再判断；如需回复，可优先用澄清式问法确认优先级与期望。"
    )

    return {
        "answer": answer,
        "updated_follow_up_questions": None,
        "round": round_num,
        "max_rounds": 3,
    }
