"""
应用配置管理。

基于 pycore.core.ConfigManager 从 backend/.env 加载配置。
"""

import json
from pathlib import Path
from typing import Any, Literal

from dotenv import dotenv_values
from pydantic import Field

from pycore.core import BaseSettings, ConfigLoader, ConfigManager
from pycore.core.exceptions import ConfigurationError

ENV_PATH = Path(__file__).parent.parent.parent / ".env"


class EnvConfigLoader(ConfigLoader):
    """从 .env 文件加载配置（不写入进程环境变量）。"""

    def supports(self, path: Path) -> bool:
        return path.suffix == ".env" or path.name.endswith(".env")

    def load(self, path: Path) -> dict[str, Any]:
        if not path.exists():
            raise ConfigurationError(
                f"Configuration file not found: {path}",
                config_path=str(path),
            )
        raw_values = dotenv_values(path)
        env_map = {k: v for k, v in raw_values.items() if v is not None}
        return _env_to_settings_dict(env_map)


def _parse_bool(value: str, default: bool = False) -> bool:
    return value.lower() in ("true", "1", "yes")


def _parse_list(value: str, default: list[str]) -> list[str]:
    try:
        parsed = json.loads(value)
        if isinstance(parsed, list):
            return [str(item) for item in parsed]
    except json.JSONDecodeError:
        pass
    return [item.strip() for item in value.split(",") if item.strip()]


def _env_to_settings_dict(env_map: dict[str, str]) -> dict[str, Any]:
    """将 .env 键值映射为 Settings 字段字典。"""
    default_cors = [
        "http://localhost:5199",
        "http://127.0.0.1:5199",
        "http://localhost:5175",
        "http://127.0.0.1:5175",
    ]
    cors_raw = env_map.get("CORS_ORIGINS")
    cors_origins = _parse_list(cors_raw, default_cors) if cors_raw else default_cors

    return {
        "debug": _parse_bool(env_map.get("DEBUG", "false")),
        "secret_key": env_map.get("SECRET_KEY", "dev-secret-key"),
        "host": env_map.get("HOST", "0.0.0.0"),
        "port": int(env_map.get("PORT", "8099")),
        "cors_origins": cors_origins,
        "deepseek_api_key": env_map.get("DEEPSEEK_API_KEY", ""),
        "deepseek_base_url": env_map.get(
            "DEEPSEEK_BASE_URL", "https://api.deepseek.com"
        ),
        "deepseek_model": env_map.get("DEEPSEEK_MODEL", "deepseek-chat"),
        "llm_mock": _parse_bool(env_map.get("LLM_MOCK", "false")),
    }


class Settings(BaseSettings):
    """应用配置（从 backend/.env 读取）。"""

    debug: bool = Field(default=False)
    secret_key: str = Field(default="dev-secret-key")
    host: str = Field(default="0.0.0.0")
    port: int = Field(default=8099)
    cors_origins: list[str] = Field(
        default_factory=lambda: [
            "http://localhost:5199",
            "http://127.0.0.1:5199",
            "http://localhost:5175",
            "http://127.0.0.1:5175",
        ]
    )
    deepseek_api_key: str = Field(default="")
    deepseek_base_url: str = Field(default="https://api.deepseek.com")
    deepseek_model: str = Field(default="deepseek-chat")
    llm_mock: bool = Field(default=False)


_config = ConfigManager[Settings]()
_config.register_loader(EnvConfigLoader()).load(Settings, ENV_PATH)
settings = _config.settings


def get_llm_mode() -> Literal["mock", "live"]:
    """根据 Key 与 LLM_MOCK 开关返回当前 LLM 模式。"""
    if settings.llm_mock or not settings.deepseek_api_key.strip():
        return "mock"
    return "live"
