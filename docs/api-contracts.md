# 接口契约

> 前端 Mock 和后端实现的唯一对齐依据。任何变更必须同步更新本文件。

## 通用约定

### Base URL

- 开发环境后端：`http://localhost:8099`
- 开发环境前端代理：`/api` → `http://127.0.0.1:8099`
- API 前缀：`/api/v1`

### 认证

MVP **无登录**。除 `GET /health` 外，业务接口无需 `Authorization` Header。

### 统一响应格式

**成功：**

```json
{"code": 200, "message": "success", "data": { }}
```

**错误：**

```json
{"code": 40001, "message": "参数校验失败", "data": null}
```

### HTTP 状态码

| HTTP | 含义 |
|------|------|
| 200 | 成功 |
| 400 | 参数错误 |
| 422 | 拒答（非对话/违规内容） |
| 500 | 服务器内部错误 |
| 503 | LLM 服务不可用且 Mock 未启用 |

### 业务错误码（`code` 字段）

| code | 含义 |
|------|------|
| 200 | 成功 |
| 40001 | 参数校验失败（空对话、超长、文化缺失等） |
| 42201 | 拒答（非对话文本） |
| 42202 | 拒答（辱骂/攻击性内容） |
| 42203 | 拒答（违法/有害内容） |
| 50001 | 服务器内部错误 |
| 50002 | LLM 调用失败 |
| 50301 | LLM 未配置且 Mock 关闭 |

---

## 公共类型

```typescript
/** 公司文化 */
type CompanyCulture =
  | "wolf"
  | "gentle"
  | "bureaucratic"
  | "startup"
  | "foreign"
  | "traditional"
  | "internet"
  | "unknown";

/** 老板性格（用户主观选择，供 LLM 语境参考） */
type BossPersonality =
  | "unknown"
  | "direct"
  | "reserved"
  | "detail"
  | "emotional"
  | "micromanage"
  | "delegating"
  | "diplomatic";

/** 沟通风险等级 */
type RiskLevel = "low" | "medium" | "high";

/** 拒答原因 */
type RefusalReasonCode = "empty" | "not_conversation" | "abusive" | "illegal";

/** 分析请求 */
interface AnalyzeRequest {
  department: string | null;
  position: string | null;
  company_culture: CompanyCulture;
  boss_personality: BossPersonality;
  conversation: string;
  user_focus: string | null;
}

/** 分析成功结果 */
interface AnalyzeResult {
  refused: false;
  risk_level: RiskLevel;
  risk_reason: string;
  focus_answer: string | null;
  literal_translation: string;
  potential_meanings: string[];
  suggested_reply: string;
  not_suggested_replies: string[];
  follow_up_questions: string[];
  disclaimer: string;
}

/** 拒答结果 */
interface RefusalResult {
  refused: true;
  reason_code: RefusalReasonCode;
  message: string;
}

/** 分析接口 data 联合类型 */
type AnalyzeResponseData = AnalyzeResult | RefusalResult;

/** 追问请求 */
interface FollowUpRequest {
  analysis_context: {
    request: AnalyzeRequest;
    result: AnalyzeResult;
  };
  question: string;
  round: number;
}

/** 追问响应 */
interface FollowUpResponse {
  answer: string;
  updated_follow_up_questions: string[] | null;
  round: number;
  max_rounds: number;
}

/** 健康检查 */
interface HealthData {
  status: "ok";
  version: string;
  llm_mode: "live" | "mock";
}
```

### 字段约束

| 字段 | 类型 | 约束 |
|------|------|------|
| `department` | string \| null | 最大 50 字符 |
| `position` | string \| null | 最大 50 字符 |
| `company_culture` | CompanyCulture | 必填 |
| `boss_personality` | BossPersonality | 必填，默认 `unknown` |
| `conversation` | string | 必填，1–1000 字符 |
| `user_focus` | string \| null | 最大 500 字符 |
| `potential_meanings` | string[] | 1–5 条 |
| `not_suggested_replies` | string[] | 1–3 条 |
| `follow_up_questions` | string[] | 0–3 条 |
| `focus_answer` | string \| null | 回应 `user_focus`；无关注点时为 `null` |
| `disclaimer` | string | 固定：`基于文本的沟通辅助分析，非读心，非对真实想法的准确判断。` |
| `question`（追问） | string | 1–200 字符 |
| `round`（追问） | number | 1–3 |

---

## 接口清单

### GET /health

**说明：** 服务健康检查，无认证。

**请求参数：** 无

**响应（成功 HTTP 200）：**

```json
{
  "code": 200,
  "message": "success",
  "data": {
    "status": "ok",
    "version": "1.0.0",
    "llm_mode": "live"
  }
}
```

`llm_mode` 为 `mock` 时表示当前使用 Mock 降级（无有效 `DEEPSEEK_API_KEY` 或显式开启 `LLM_MOCK=true`）。

---

### POST /api/v1/analyze

**说明：** 基于聊天记录生成沟通辅助分析。空对话由前端拦截；服务端仍校验并可能拒答。

**请求头：**

```text
Content-Type: application/json
```

**请求体：**

```json
{
  "department": "产品部",
  "position": "经理",
  "company_culture": "internet",
  "boss_personality": "reserved",
  "conversation": "老板：这个需求你先再看看吧\n我：好的，哪里需要调整吗？\n老板：你自己先判断一下",
  "user_focus": "老板是不是不满意？"
}
```

**响应（成功 HTTP 200，正常分析）：**

```json
{
  "code": 200,
  "message": "success",
  "data": {
    "refused": false,
    "risk_level": "medium",
    "risk_reason": "「你自己先判断一下」可能是在试探你的主动性，也或许是在回避给出明确方向。",
    "literal_translation": "老板没有直接说哪里不对，而是让你自己先想清楚再回应。",
    "potential_meanings": [
      "可能希望你先拿出判断和方案，而不是反复追问细节",
      "或许老板此刻没时间细聊，想先看你的理解是否到位",
      "在互联网大厂文化语境下，也可能是在考察你的 ownership"
    ],
    "suggested_reply": "收到。我先梳理两个方向：一是按现有理解推进并标注假设；二是列出待确认点今晚同步您。您看哪种方式更合适？",
    "not_suggested_replies": [
      "「那到底要改哪里？」——容易显得被动",
      "「好的」然后不再跟进——可能被认为缺乏主动性"
    ],
    "follow_up_questions": [
      "您希望我优先确认的是方向还是细节？",
      "有没有可以参考的对标或边界？"
    ],
    "focus_answer": "单从这段文字无法断定老板一定不满意，但「你自己先判断一下」或许在试探你的主动性；建议你先用澄清式回复确认方向，再观察后续反馈。",
    "disclaimer": "基于文本的沟通辅助分析，非读心，非对真实想法的准确判断。"
  }
}
```

**响应（拒答 HTTP 422，非对话）：**

```json
{
  "code": 42201,
  "message": "refused",
  "data": {
    "refused": true,
    "reason_code": "not_conversation",
    "message": "这看起来不是一段对话记录。请粘贴你与老板的真实聊天记录（可用「老板：」「我：」标注）"
  }
}
```

**响应（拒答 HTTP 422，辱骂）：**

```json
{
  "code": 42202,
  "message": "refused",
  "data": {
    "refused": true,
    "reason_code": "abusive",
    "message": "抱歉，我无法分析包含辱骂或攻击性内容的内容。请修改后重试"
  }
}
```

**响应（参数错误 HTTP 400）：**

```json
{
  "code": 40001,
  "message": "conversation 不能为空",
  "data": null
}
```

```json
{
  "code": 40001,
  "message": "conversation 超过 1000 字符",
  "data": null
}
```

```json
{
  "code": 40001,
  "message": "company_culture 无效",
  "data": null
}
```

**响应（LLM 不可用 HTTP 503）：**

```json
{
  "code": 50301,
  "message": "LLM 服务暂不可用",
  "data": null
}
```

---

### POST /api/v1/follow-up

**说明：** 基于已有分析结果进行追问补充。每份分析最多 3 轮（`round` 1–3）。

**请求体：**

```json
{
  "analysis_context": {
    "request": {
      "department": "产品部",
      "position": "经理",
      "company_culture": "internet",
      "conversation": "老板：这个需求你先再看看吧\n我：好的，哪里需要调整吗？\n老板：你自己先判断一下",
      "user_focus": "老板是不是不满意？"
    },
    "result": {
      "refused": false,
      "risk_level": "medium",
      "risk_reason": "「你自己先判断一下」可能是在试探你的主动性，也或许是在回避给出明确方向。",
      "literal_translation": "老板没有直接说哪里不对，而是让你自己先想清楚再回应。",
      "potential_meanings": [
        "可能希望你先拿出判断和方案，而不是反复追问细节"
      ],
      "suggested_reply": "收到。我先梳理两个方向…",
      "not_suggested_replies": ["「那到底要改哪里？」"],
      "follow_up_questions": ["您希望我优先确认的是方向还是细节？"],
      "disclaimer": "基于文本的沟通辅助分析，非读心，非对真实想法的准确判断。"
    }
  },
  "question": "如果老板只是随口一说，我是不是反应过度了？",
  "round": 1
}
```

**响应（成功 HTTP 200）：**

```json
{
  "code": 200,
  "message": "success",
  "data": {
    "answer": "从现有文本 alone 难以断定老板是否「随口一说」。若对方一贯简短，或许不必过度解读；若近期反复出现类似模糊指令，则更值得用澄清式提问确认优先级。",
    "updated_follow_up_questions": null,
    "round": 1,
    "max_rounds": 3
  }
}
```

**响应（追问轮次超限 HTTP 400）：**

```json
{
  "code": 40001,
  "message": "追问次数已达上限（3 轮）",
  "data": null
}
```

**响应（参数错误 HTTP 400）：**

```json
{
  "code": 40001,
  "message": "question 不能为空",
  "data": null
}
```

**响应（LLM 失败 HTTP 500）：**

```json
{
  "code": 50002,
  "message": "LLM 调用失败",
  "data": null
}
```

---

## LLM 输出 JSON Schema（分析）

后端解析 LLM 响应时使用的目标结构（`refused: false` 时）：

```json
{
  "risk_level": "low | medium | high",
  "risk_reason": "string",
  "focus_answer": "string | null",
  "literal_translation": "string",
  "potential_meanings": ["string"],
  "suggested_reply": "string",
  "not_suggested_replies": ["string"],
  "follow_up_questions": ["string"]
}
```

LLM 判定需拒答时返回：

```json
{
  "refused": true,
  "reason_code": "not_conversation | abusive | illegal",
  "message": "string"
}
```

---

## 前端 localStorage 约定（无后端接口）

**存储键：** `boss-decoder-history`

**结构：**

```typescript
interface AnalysisRecord {
  id: string;
  created_at: string;
  request: AnalyzeRequest;
  result: AnalyzeResponseData;
  follow_ups: Array<{
    question: string;
    answer: string;
    round: number;
  }>;
}
```

- 最多保留 50 条，超出删除最旧记录
- 拒答记录（`refused: true`）不写入历史列表

---

## 环境变量（后端）

| 变量 | 必填 | 说明 |
|------|------|------|
| `DEEPSEEK_API_KEY` | 联调时必填 | DeepSeek API Key |
| `DEEPSEEK_BASE_URL` | 否 | 默认 `https://api.deepseek.com` |
| `DEEPSEEK_MODEL` | 否 | 默认 `deepseek-chat` |
| `LLM_MOCK` | 否 | `true` 时强制 Mock，忽略 Key |
| `CORS_ORIGINS` | 否 | 开发默认 `http://localhost:5173` |

---

## 变更记录

| 日期 | 变更 |
|------|------|
| 2026-06-07 | 初版：analyze、follow-up、health |
