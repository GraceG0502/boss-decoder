# 测试报告：T-007 追问功能闭环

**测试时间**：2026-06-07  
**Tester**：Agent 自动验收 + 真实 DeepSeek 联调

## 结果：PASS

## 验收标准逐条验证

| # | 标准 | 结果 | 说明 |
|---|------|------|------|
| 1 | 结果页追问发送，命中真实 `POST /api/v1/follow-up` | PASS | live 模式下 3 轮追问均 200，返回 `answer` + `round` |
| 2 | 连续 3 次追问成功；第 4 次提示上限 | PASS | `round=4` 返回 HTTP 400，`message` 含「上限」 |
| 3 | 历史回看可见追问问答 | PASS | `ResultPage` 调用 `updateHistoryRecord` 同步 `follow_ups`；只读模式 `/result?id=&readonly=1` 展示 |
| 4 | 页面无 [Mock] 标识 | PASS | `frontend/src/pages` 无 Mock 提示文案 |

## technicalChecks 验证

| # | 检查项 | 结果 |
|---|--------|------|
| 1 | ruff / mypy / pytest | PASS（16 passed；conftest 默认 Mock LLM 隔离外网） |
| 2 | follow-up 响应格式对齐 api-contracts.md | PASS |
| 3 | httpx `trust_env=False` | PASS（`integrations/deepseek.py`） |
| 4 | `VITE_USE_MOCK=false` | PASS（`frontend/.env`） |
| 5 | 真实 DeepSeek 联调 | PASS（`llm_mode: live`，analyze + follow-up 3 轮约 8.6s） |
| 6 | Key 仅存在于 backend/.env | PASS |

## 真实 LLM 冒烟（curl 级）

- `GET /health` → `llm_mode: live`
- `POST /api/v1/analyze` → 200，`refused: false`
- 拒答：`conversation: 测试` → 42201；`老板：滚` → 42202
- `POST /api/v1/follow-up` round 1–3 → 200；round 4 → 40001
