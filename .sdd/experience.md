# 项目经验

> 当前项目长期有效的经验。  
> Developer / Tester / Bugfix 在任务完成后维护本文件。

---

## Harness 系统经验摘要

新项目开始时，Developer / Tester / Bugfix 需要同时参考：

- 当前项目经验：`.sdd/experience.md`
- 系统级经验：`<Harness 根目录>/memory/harness-experience.md`

---

### T-001: 前端工程脚手架初始化（ADM H5）

**经验**：
- Vite + React 18 + TypeScript + Ant Design Mobile 5 技术栈适配顺利
- 移动端 H5 项目使用 `antd-mobile` 而非桌面版 `antd`，组件 API 有差异
- Vite 代理配置必须使用 `loadEnv` 从环境变量读取后端目标，支持 Agent 端口（8099）和用户门禁端口（8003）动态切换
- 相对路径 `/api` + Vite 代理是避免本地开发 CORS 的标准方案
- 占位页面预留粉紫渐变视觉壳层，后续任务可直接填充业务内容

**避坑**：
- ESLint 检查未使用的导入（`List`），需及时移除避免门禁失败
- 环境变量必须以 `VITE_` 前缀才能在客户端访问
- `vite.config.ts` 修改后必须重启开发服务器才能生效
- React Router v7 使用 `createBrowserRouter` 而非 v5 的 `<BrowserRouter>`

---

### T-002: P01 首页 Mock 实现

**经验**：
- 前端任务必须先完整读取原型文件（`docs/prototypes/index.html` 和 `assets/styles.css`, `assets/common.js`），所有页面文案（标题、副标题、按钮文字、Placeholder、Toast 提示）必须逐字对齐原型，禁止凭感觉写文案
- TypeScript 类型定义必须严格对齐 `docs/api-contracts.md`，不能凭记忆或猜测
- Mock 数据字段必须是 api-contracts.md 已定义字段的**子集**，禁止在 Mock 中添加 api-contracts.md 未定义的字段
- Ant Design Mobile 5 组件适配要点：
  - `Picker` 组件需要通过 `children` render props 模式实现触发器 UI
  - `TextArea` 组件自带 `showCount` 属性显示字符计数，不需要手动实现
  - `Toast.show()` 支持 `position: 'center'` 和 `duration` 参数
  - `Button` 组件自带 `loading` 属性，不需要额外 Spinner
- 粉紫渐变视觉设计通过 CSS 变量（`:root`）统一管理色值，便于后续主题扩展
- Router state 传递复杂对象（`AnalysisRecord`）比 Zustand 全局状态更适合单次跳转场景
- 前端前置校验（`validateConversation`）与原型 `common.js` 保持一致，避免用户体验差异

**避坑**：
- Ant Design Mobile `Picker` 的 `value` 必须是数组（对应 `columns` 的多列结构），单列也要用 `[value]`
- `import.meta.env.VITE_USE_MOCK` 环境变量是字符串 `'true'` / `'false'`，不是布尔值，需要 `=== 'true'` 判断
- 原型 HTML 中的 emoji 字符（如 😉 ✨ 💼 💬）可以直接用在 JSX 中，但 HTML 实体（如 `&#10;`）在 JSX `placeholder` 中需要写成 `\n`
- Ant Design Mobile 样式覆盖时需要提高选择器权重（`.adm-text-area` 等），否则会被组件库默认样式覆盖
- `router.navigate('/result', { state: { record } })` 时，如果 ResultPage 组件未读取 `location.state`，会导致数据丢失

**修复经验（2026-06-07 Retry）**：

**陷阱 1：原型装饰元素遗漏**
- 首次实现时遗漏了原型 `docs/prototypes/index.html` L23-26 的 `hero-deco` 装饰块（紫色 `?!` 气泡 + 黄色 `★` 星标，`aria-hidden`）
- 原因：实现时只关注了主要功能元素（标题、表单、按钮），忽略了 `aria-hidden` 的纯装饰元素
- 修复：补充完整 DOM 结构和对齐 `docs/prototypes/assets/styles.css` L182-217 的装饰样式

**陷阱 2：disabled 按钮与 Toast 校验冲突**
- 验收标准要求「空对话时按钮灰色不可点击 + 尝试点击时看到 Toast」，但首次实现用 `disabled={true}` 导致点击事件被浏览器拦截，Toast 无法触发
- 原因：误以为「不可点击」等价于 `disabled` 属性，未理解验收标准要求「点击时 Toast」
- 修复：空对话时不设 `disabled` 属性，用样式类 `.btn-disabled-style` 表达灰色外观；只有 loading 时才真正禁用按钮

**[SYSTEM] 建议更新规则**：
- Developer 实现前端页面前，须对照 `docs/prototypes/*.html` 逐元素 checklist（含 `aria-hidden` 装饰元素），不得只实现主要功能元素
- 若验收标准要求「disabled 外观 + 点击 Toast」，不得对按钮设 `disabled` 属性，仅用样式类表达不可提交态

---

### T-003 / T-004: 结果页 + 历史记录 Mock

**经验**：
- 用户视觉迭代（奶油背景、去白底悬浮、星级风险）与任务验收可并存，免责声明「不可关闭」= 内容始终展示，不必 `position: fixed`
- 拒答态应跳转 `/result` 展示 `RefusalResult`，而非仅在首页 Toast 拦截
- 历史回看用 `/result?id=xxx&readonly=1` + localStorage 加载，比全局 Zustand 更清晰
- `SwipeAction` + `Dialog.confirm` 覆盖左滑删除与二次确认；长按可用 `onContextMenu` 作桌面兜底
- `seedHistoryIfEmpty()` 放在 `useState` 惰性初始化，避免 effect 内同步 setState 触发 lint

**避坑**：
- 分析成功才 `addHistoryRecord`；`refused: true` 必须跳过写入
- 追问后需 `updateHistoryRecord` 同步 `follow_ups` 到 localStorage

---

### T-005: 后端基础设施 B00

**经验**：
- `boss-decoder/pyproject.toml` 需独立项目名与 `testpaths = ["backend/tests"]`，mypy 需 `exclude = ["pycore/"]`
- pycore 依赖 `loguru`、`tomli`，需在项目 dependencies 中声明
- `get_llm_mode()`：无 Key 或 `LLM_MOCK=true` 返回 `mock`

**避坑**：
- 启动：`cd backend && PYTHONPATH=.. .venv/bin/python -m uvicorn src.main:app --host 127.0.0.1 --port 8099`
- 8099 若被其他项目占用，curl 会打到旧服务，以 pytest 为准

---

### T-006: 分析 API 闭环

**经验**：
- `POST /api/v1/analyze` 拒答返回 HTTP 422 + `data.refused=true`；参数错误 40001
- `get_llm_mode()==mock` 时走 `mock/analyze_mock.py`，与前端 Mock 字段一致
- FastAPI 路由返回 `JSONResponse | dict` 需 `response_model=None`
- 前端 `validateStatus` 接受 422 以便拿到拒答 `data`

**避坑**：
- 改后端后需重启 8099 上的 uvicorn，否则仍跑旧代码
- `VITE_USE_MOCK=false` 后需重启 Vite dev server

---

### T-007: 追问 API 闭环

**经验**：
- `POST /api/v1/follow-up` 成功 200；`round>3` 或空 `question` 返回 40001
- Mock 降级逻辑与 analyze 一致：`get_llm_mode()==mock` 或 `LLM_MOCK=true` 时走 `mock/follow_up_mock.py`
- 前端 `followUp.ts` 错误处理应对齐 `analyze.ts`：用 `validateStatus` + 抛出 `Error(message)`，ResultPage Toast 展示后端文案

**避坑**：
- 拒答结果（`refused: true`）在 Pydantic 层即被 `AnalyzeResultModel` 拦截，无需单独业务分支
- 改后端后重启 8099 uvicorn；追问联调依赖分析结果页已有 `record`
- Key 写入 `backend/.env` 后设 `LLM_MOCK=false` 并重启后端；`/health` 的 `llm_mode` 应为 `live`
- `VITE_API_BASE_URL=/api` 时 service 路径应写 `/v1/analyze`，禁止再写 `/api/v1/...`（会变成 `/api/api/v1/...` 404）

---
