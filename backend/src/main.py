"""
FastAPI 应用主入口。

运行：cd backend && PYTHONPATH=.. python3 -m uvicorn src.main:app --reload --host 127.0.0.1 --port 8099
"""

from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse

from pycore.api import APIServer
from pycore.core import Logger, LoggerConfig, LogLevel, get_logger
from src.api.routes import analyze, follow_up
from src.core.config import get_llm_mode, settings

APP_VERSION = "1.0.0"

Logger.configure(
    LoggerConfig(level=LogLevel.INFO, app_name="boss-decoder", json_format=False)
)
logger = get_logger()

server = APIServer()
server.config.title = "职场沟通分析助手 API"
server.config.version = APP_VERSION
server.config.host = settings.host
server.config.port = settings.port
server.config.debug = settings.debug
server.config.cors_origins = settings.cors_origins
server.config.cors_methods = ["*"]
server.config.cors_headers = ["*"]

app = server.app

for route in list(app.routes):
    if getattr(route, "path", None) == "/health":
        app.routes.remove(route)
        break


@app.exception_handler(RequestValidationError)
async def request_validation_handler(
    _request: object, _exc: RequestValidationError
) -> JSONResponse:
    return JSONResponse(
        status_code=400,
        content={"code": 40001, "message": "参数校验失败", "data": None},
    )


server.include_router(analyze.router)
server.include_router(follow_up.router)


@app.get("/health")
async def health_check() -> dict:
    """健康检查（对齐 api-contracts.md）。"""
    return {
        "code": 200,
        "message": "success",
        "data": {
            "status": "ok",
            "version": APP_VERSION,
            "llm_mode": get_llm_mode(),
        },
    }


if __name__ == "__main__":
    import uvicorn

    uvicorn.run(
        "src.main:app",
        host=settings.host,
        port=settings.port,
        reload=settings.debug,
    )
