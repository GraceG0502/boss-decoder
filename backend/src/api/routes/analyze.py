"""POST /api/v1/analyze"""

from fastapi import APIRouter
from fastapi.responses import JSONResponse

from src.models.schemas import AnalyzeRequestModel
from src.services.analyze import (
    AnalyzeValidationError,
    LLMServiceError,
    analyze_conversation,
    refusal_http_code,
)

router = APIRouter(prefix="/api/v1", tags=["analyze"])


@router.post("/analyze", response_model=None)
async def analyze_endpoint(body: AnalyzeRequestModel) -> JSONResponse | dict:
    """分析聊天记录。"""
    try:
        result = await analyze_conversation(body.model_dump())
    except AnalyzeValidationError as exc:
        return JSONResponse(
            status_code=400,
            content={"code": 40001, "message": exc.message, "data": None},
        )
    except LLMServiceError:
        return JSONResponse(
            status_code=500,
            content={"code": 50002, "message": "LLM 调用失败", "data": None},
        )

    if result.get("refused"):
        reason = str(result.get("reason_code", "not_conversation"))
        return JSONResponse(
            status_code=422,
            content={
                "code": refusal_http_code(reason),
                "message": "refused",
                "data": result,
            },
        )

    return {"code": 200, "message": "success", "data": result}
