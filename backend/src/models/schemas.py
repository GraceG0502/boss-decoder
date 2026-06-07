"""API 请求/响应 Pydantic 模型（对齐 api-contracts.md）。"""

from typing import Literal

from pydantic import BaseModel, Field

CompanyCulture = Literal[
    "wolf",
    "gentle",
    "bureaucratic",
    "startup",
    "foreign",
    "traditional",
    "internet",
    "unknown",
]

RiskLevel = Literal["low", "medium", "high"]

RefusalReasonCode = Literal["empty", "not_conversation", "abusive", "illegal"]

DISCLAIMER = "基于文本的沟通辅助分析，非读心，非对真实想法的准确判断。"

VALID_CULTURES: set[str] = {
    "wolf",
    "gentle",
    "bureaucratic",
    "startup",
    "foreign",
    "traditional",
    "internet",
    "unknown",
}

BossPersonality = Literal[
    "unknown",
    "direct",
    "reserved",
    "detail",
    "emotional",
    "micromanage",
    "delegating",
    "diplomatic",
]

VALID_BOSS_PERSONALITIES: set[str] = {
    "unknown",
    "direct",
    "reserved",
    "detail",
    "emotional",
    "micromanage",
    "delegating",
    "diplomatic",
}


class AnalyzeRequestModel(BaseModel):
    department: str | None = Field(default=None, max_length=50)
    position: str | None = Field(default=None, max_length=50)
    company_culture: str
    boss_personality: str = Field(default="unknown")
    conversation: str = Field(..., max_length=1000)
    user_focus: str | None = Field(default=None, max_length=500)


class RefusalResultModel(BaseModel):
    refused: Literal[True] = True
    reason_code: RefusalReasonCode
    message: str


class AnalyzeResultModel(BaseModel):
    refused: Literal[False] = False
    risk_level: RiskLevel
    risk_reason: str
    focus_answer: str | None = None
    literal_translation: str
    potential_meanings: list[str]
    suggested_reply: str
    not_suggested_replies: list[str]
    follow_up_questions: list[str]
    disclaimer: str = DISCLAIMER


class AnalysisContextModel(BaseModel):
    request: AnalyzeRequestModel
    result: AnalyzeResultModel


class FollowUpRequestModel(BaseModel):
    analysis_context: AnalysisContextModel
    question: str = Field(..., max_length=200)
    round: int


class FollowUpResponseModel(BaseModel):
    answer: str
    updated_follow_up_questions: list[str] | None
    round: int
    max_rounds: int = 3
