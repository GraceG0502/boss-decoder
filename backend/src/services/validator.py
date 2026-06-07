"""
对话校验服务。

参考前端 mocks/analyze.ts 的 validateConversation 逻辑保持一致。
"""

import re
from typing import Literal


def validate_conversation(text: str) -> tuple[bool, Literal["empty", "not_conversation", "abusive", "illegal"] | None, str | None]:
    """
    校验对话文本。

    Returns:
        (ok, reason_code, message)
        - ok=True: 校验通过
        - ok=False: 校验失败，reason_code 和 message 描述原因
    """
    trimmed = text.strip()

    # 空输入
    if not trimmed:
        return False, "empty", "conversation 不能为空"

    # 辱骂/攻击性内容
    abusive_pattern = re.compile(r"傻逼|去死|废物|滚")
    if abusive_pattern.search(trimmed):
        return False, "abusive", "抱歉，我无法分析包含辱骂或攻击性内容的内容。请修改后重试"

    # 非对话启发式判断（与前端逻辑对齐）
    has_dialogue = bool(
        re.search(r"老板[：:]", trimmed, re.IGNORECASE)
        or re.search(r"领导[：:]", trimmed, re.IGNORECASE)
        or ("：" in trimmed and len(trimmed.split("\n")) >= 2)
    )
    is_short_noise = len(trimmed) < 8 and not has_dialogue

    if is_short_noise or (not has_dialogue and len(trimmed) < 30):
        return (
            False,
            "not_conversation",
            "这看起来不是一段对话记录。请粘贴你与老板的真实聊天记录（可用「老板：」「我：」标注）",
        )

    return True, None, None
