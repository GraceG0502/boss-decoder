# 职场沟通分析助手 — 启动指南

本文档说明如何在本地启动前后端并完成全流程联调。敏感配置（API Key 等）**只能写入 `backend/.env`**，不得出现在本文档或其他可读产物中。

## 环境要求

| 组件 | 版本要求 |
|------|----------|
| Python | 3.11+（项目使用 3.14 验证通过） |
| Node.js | 18+（推荐 20 LTS） |
| npm | 9+ |

项目根目录：`Projects_Repo/boss-decoder/`

## 端口约定

| 用途 | 前端端口 | 后端端口 |
|------|----------|----------|
| Agent / Tester 自动验证 | 5199 | 8099 |
| 用户门禁验收 | 5175 | 8003 |

前端通过 Vite 代理将 `/api` 转发到后端；`VITE_API_BASE_URL` 必须使用相对路径 `/api`，禁止写完整后端 URL（避免 CORS）。

## 1. 安装依赖

```bash
cd Projects_Repo/boss-decoder

# 后端（虚拟环境建议放在项目根 .venv/）
python3 -m venv .venv
source .venv/bin/activate          # Windows: .venv\Scripts\activate
pip install -e ".[dev]"

# 前端
cd frontend && npm install
```

## 2. 配置环境变量

### 后端 `backend/.env`

```bash
cp backend/.env.example backend/.env
```

| 字段 | 说明 |
|------|------|
| `PORT` | 后端监听端口，Agent 验证用 `8099`，用户门禁用 `8003` |
| `DEEPSEEK_API_KEY` | DeepSeek API Key（真实 LLM 必填） |
| `DEEPSEEK_BASE_URL` | 默认 `https://api.deepseek.com` |
| `DEEPSEEK_MODEL` | 默认 `deepseek-chat` |
| `LLM_MOCK` | `true` 时强制 Mock，忽略 Key；`false` 且有 Key 时走真实 LLM |
| `CORS_ORIGINS` | 须包含 `localhost` / `127.0.0.1` 的 `5199` 与 `5175` |

**Mock / 真实 LLM 切换：**

- **Mock 模式**：`LLM_MOCK=true` 或留空 `DEEPSEEK_API_KEY` → `GET /health` 返回 `llm_mode: mock`
- **真实 LLM**：填入 `DEEPSEEK_API_KEY` 且 `LLM_MOCK=false` → `llm_mode: live`
- LLM 调用失败且 `LLM_MOCK=true` 时，analyze / follow-up 自动降级为内置 Mock JSON

### 前端 `frontend/.env`

```env
VITE_API_BASE_URL=/api
VITE_USE_MOCK=false
VITE_BACKEND_PROXY_TARGET=http://127.0.0.1:8099
```

| 字段 | 说明 |
|------|------|
| `VITE_USE_MOCK` | `true` 走 `frontend/src/mocks/*`；`false` 走真实后端 |
| `VITE_BACKEND_PROXY_TARGET` | Vite 代理目标；用户门禁改为 `http://127.0.0.1:8003` |

修改 `.env` 后需**重启**对应 dev server。

## 3. 启动服务

**终端 1 — 后端（8099）：**

```bash
cd Projects_Repo/boss-decoder/backend
PYTHONPATH=.. ../.venv/bin/python -m uvicorn src.main:app --host 127.0.0.1 --port 8099
```

**终端 2 — 前端（5199）：**

```bash
cd Projects_Repo/boss-decoder/frontend
npm run dev
```

访问：http://localhost:5199

## 4. 健康检查

```bash
curl -s http://127.0.0.1:8099/health | python3 -m json.tool
```

预期：`status: ok`，`llm_mode` 与当前 `.env` 配置一致。

## 5. 全流程验收步骤

1. **首页**：粘贴对话 → 选公司文化 →「一键分析」→ 跳转结果页
2. **结果页**：查看六维分析 → 复制建议回复 → 底部追问（最多 3 轮）
3. **历史**：右上角进入历史 → 点开记录只读回看（含追问）→ 左滑删除 / 清空
4. **拒答**：输入「测试」或辱骂内容 → 跳转结果页展示拒答，**不入历史**
5. **再分析**：结果页或历史返回首页重新分析

## 6. 自动化测试

```bash
# 后端
cd Projects_Repo/boss-decoder
.venv/bin/python -m ruff check backend/src backend/tests
.venv/bin/python -m mypy backend/src backend/tests
.venv/bin/python -m pytest backend/tests -q

# 前端
cd frontend
npm run type-check
npm run lint
npm run test
npm run build
```

> pytest 默认 Mock LLM（不依赖外网）；真实 LLM 联调以运行中服务的 curl / 浏览器验收为准。

## 7. 常见问题

| 现象 | 处理 |
|------|------|
| 分析/追问 500 | 检查 `DEEPSEEK_API_KEY`、网络；或临时设 `LLM_MOCK=true` |
| 前端 404 `/api/api/...` | 确认 `VITE_API_BASE_URL=/api`，service 路径不要再加 `/api` 前缀 |
| 改 `.env` 不生效 | 重启 uvicorn / Vite dev server |
| 8099 被占用 | `lsof -i :8099` 查进程并结束旧 uvicorn |
