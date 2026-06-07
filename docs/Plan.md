# 开发计划

> 设计阶段与开发阶段的衔接文件。所有开发进度以本文件为准。

## 一、功能清单总览

| 序号 | 功能名称 | 一句话描述 | 对应页面 | 优先级 | 状态 |
|------|---------|-----------|---------|--------|------|
| F01 | 工作背景填写 | 部门/职位/公司文化选择 | P01 | MVP | 待开发 |
| F02 | 对话与关注点输入 | 粘贴对话、快捷标签、字数限制 | P01 | MVP | 待开发 |
| F03 | 一键分析 | 校验后调用 analyze API | P01→P02 | MVP | 待开发 |
| F04 | 风险与六维展示 | 展示分析结果六块内容 | P02 | MVP | 待开发 |
| F05 | 一键复制建议回复 | 复制到剪贴板 + Toast | P02 | MVP | 待开发 |
| F06 | 追问 | 最多 3 轮 follow-up | P02 | MVP | 待开发 |
| F07 | 免责声明 | P02 底部固定展示 | P02 | MVP | 待开发 |
| F08 | 本地历史列表 | localStorage 读写、50 条上限 | P03 | MVP | 待开发 |
| F09 | 历史查看与删除 | 回看结果、单条/清空删除 | P03 | MVP | 待开发 |
| F10 | 输入拒答 | 空/非对话/辱骂/违法拒答 | P01/P02 | MVP | 待开发 |
| F11 | 分析 API | 后端 DeepSeek 结构化分析 | — | MVP | 待开发 |
| F12 | 追问 API | 后端追问补充 | — | MVP | 待开发 |

## 二、数据契约摘要

> 完整数据契约见 `PRD.md` 第 6 章；统一响应格式与接口字段见 `api-contracts.md`（唯一权威源）。

核心类型：`AnalyzeRequest`、`AnalyzeResult`、`RefusalResult`、`FollowUpRequest`、`FollowUpResponse`、`AnalysisRecord`（localStorage）。

无服务端持久化实体。历史仅存浏览器。

## 二点五、外部服务与测试权限清单

| 服务 | 用途 | 配置项字段 | MVP 必需 | Tester 完整联调权限 | 缺失时策略 | 状态 |
|------|------|------------|----------|--------------------|------------|------|
| DeepSeek LLM | 分析 + 追问 | `DEEPSEEK_API_KEY`, `DEEPSEEK_BASE_URL`, `DEEPSEEK_MODEL`, `LLM_MOCK` | 是 | 用户提供的测试 Key + 调用额度 | `LLM_MOCK=true` 或内置 Mock JSON | 已确认供应商；Key 开发前由用户提供，缺失可 Mock 验收 |

## 三、前端开发清单

### 前端技术选型

| 层级 | 选择 | 说明 |
|------|------|------|
| 框架 | React 18 | 移动端 H5 |
| 语言 | TypeScript | 组件、service、DTO 类型化 |
| 构建 | Vite | 开发代理、生产构建 |
| 路由 | react-router-dom v6 | `/`、`/result`、`/history` |
| 状态 | Zustand | 分析中状态、历史 store |
| 请求 | Axios | 统一 API 实例；`VITE_USE_MOCK` 切换 |
| 组件库 | Ant Design Mobile 5 | Picker、TextArea、Toast、NavBar、Dialog |
| 工程化 | ESLint + Prettier + tsc + build | 自动验收 |

| 序号 | 页面名称 | 涉及功能 | Mock 数据来源 | 状态 |
|------|---------|---------|--------------|------|
| P01 | 首页 | F01, F02, F03, F10 | `api-contracts.md` POST /analyze Mock | 待开发 |
| P02 | 分析结果 | F04, F05, F06, F07, F10 | analyze + follow-up Mock | 待开发 |
| P03 | 历史记录 | F08, F09 | localStorage + 原型 seed 数据 | 待开发 |

### 关键组件

| 组件 | 页面 | 说明 |
|------|------|------|
| `PageHeader` | P01 | 标题区 + 历史入口 + 装饰 |
| `WorkBackgroundCard` | P01 | 部门/职位/文化 Picker |
| `ConversationInputCard` | P01 | 双 TextArea + 快捷标签 |
| `GradientButton` | P01 | 一键分析，disabled 态 |
| `RiskBanner` | P02 | 签名质感锚点 |
| `ResultCoachCard` | P02 | 六维卡片容器 |
| `CopyButton` | P02 | 复制建议回复 |
| `FollowUpBar` | P02 | 底部追问输入 |
| `DisclaimerBar` | P02 | 固定免责 |
| `HistoryListItem` | P03 | 摘要 + 风险点 + 滑动删除 |

### 前端自动验收标准

- [ ] 所有页面 UI 与 `docs/prototypes/` 一致（粉紫渐变、卡片布局）
- [ ] Mock 模式下完整走通 P01→P02→P03
- [ ] Mock 数据格式与 `api-contracts.md` 一致
- [ ] 空对话按钮禁用 + Toast；复制成功 Toast
- [ ] ESLint + tsc + build 通过

> 前端 Mock 完成后用户门禁验收 UI/UX；之后进入后端开发并联调。

## 四、后端开发清单

| 序号 | 功能名称 | 依赖 | 对应接口 | 状态 |
|------|---------|------|---------|------|
| B00 | 基础设施 | 无 | GET /health | 待开发 |
| B01 | 输入校验与拒答 | B00 | 内置于 analyze | 待开发 |
| B02 | 分析服务（DeepSeek） | B00, B01 | POST /api/v1/analyze | 待开发 |
| B03 | 追问服务 | B02 | POST /api/v1/follow-up | 待开发 |
| B04 | Mock 降级 | B00 | analyze / follow-up | 待开发 |

### 后端任务验收规则

- 基于 `pycore/` 脚手架，禁止重写 config/server/logger
- `httpx` 调用 DeepSeek 必须 `trust_env=False`
- B00 验收：ruff/mypy 通过、`GET /health` 200
- B02/B03 验收：`VITE_USE_MOCK=false` 前后端真实联调；或 Key 缺失时 Mock 验收并 `llm_mode: mock`
- 单元测试覆盖：validator 拒答、JSON 解析、Mock 路径

## 五、功能详情（开发时逐个展开）

### F03 + B02 分析闭环

1. 前端组装 `AnalyzeRequest` 提交
2. 后端 `validator` 规则拒答（辱骂关键词、非对话启发式）
3. 组装 system/user prompt（见 PRD §10.3）
4. DeepSeek `response_format: json_object` 或解析 JSON
5. 包装 `AnalyzeResult` + 固定 disclaimer 返回
6. 前端渲染 P02，成功时 `historyStore.add`

### F06 + B03 追问闭环

1. 携带 `analysis_context` + `question` + `round`
2. 后端校验 `round <= 3`
3. LLM 生成 `answer` 文本（非完整六维重跑）
4. 前端追加到追问区或更新相关块

### F08 本地历史

- 纯前端，无后端任务
- key: `boss-decoder-history`，FIFO 50 条
- 拒答记录不入库

## 六、开发顺序建议

**阶段 1：前端 MVP（Mock，用户先验收 UI/UX）**

1. 初始化 `frontend/`（Vite + React + TS + ADM）
2. P01 首页（对齐原型）
3. P02 结果页 + Loading/拒答态
4. P03 历史页（localStorage）
5. Mock service 对齐 `api-contracts.md`
6. **用户门禁**：确认 UI/UX 与原型一致

**阶段 2：后端基础设施（自动连续执行）**

1. 初始化 `backend/`（PyCore + FastAPI）
2. `GET /health`、CORS、配置加载
3. **Agent 自动验收**

**阶段 3：逐功能闭环**

1. B01 校验 + B02 analyze API + 前端切真实
2. B03 follow-up API + 前端切真实
3. B04 Mock 降级与 `LLM_MOCK` 开关
4. **用户门禁**：真实对话分析 + 复制 + 追问

**阶段 4：E2E 回归**

1. 主路径 + 拒答分支 + 历史 CRUD
2. **用户门禁**：全流程无阻塞 Bug

---

## 七、设计产物索引

| 文件 | 用途 |
|------|------|
| `docs/PRD.md` | 产品定稿 |
| `docs/api-contracts.md` | 接口唯一权威 |
| `docs/prototypes/` | UI 验证基准 |
| `.sdd/tmp/visual-research.md` | 视觉调研 |
| `.sdd/tmp/home-page-design-ref.png` | P01 设计稿 |
