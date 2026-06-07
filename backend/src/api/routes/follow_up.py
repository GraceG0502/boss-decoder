"""POST /api/v1/follow-up"""

from fastapi import APIRouter
from fastapi.responses import JSONResponse

from src.models.schemas import FollowUpRequestModel
from src.services.follow_up import (
    FollowUpValidationError,
    LLMServiceError,
    follow_up_analysis,
)

router = APIRouter(prefix="/api/v1", tags=["follow-up"])


@router.post("/follow-up", response_model=None)
async def follow_up_endpoint(body: FollowUpRequestModel) -> JSONResponse | dict:
    """基于已有分析结果进行追问补充。"""
    try:
        result = await follow_up_analysis(body.model_dump())
    except FollowUpValidationError as exc:
        return JSONResponse(
            status_code=400,
            content={"code": 40001, "message": exc.message, "data": None},
        )
    except LLMServiceError:
        return JSONResponse(
            status_code=500,
            content={"code": 50002, "message": "LLM 调用失败", "data": None},
        )

    return {"code": 200, "message": "success", "data": result}
