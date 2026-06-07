# 职场沟通分析助手 — HTML 原型

> **原型仅用于设计验证，不作为生产前端源码。** 生产实现使用 React + TypeScript + Vite + Ant Design Mobile。

## 快速开始

1. 用浏览器打开 `index.html`（推荐手机模式 390×844）
2. 或打开 `overview.html` 三页平铺预览
3. 演示路径：首页填写 → 一键分析 → 结果页复制/追问 → 历史记录

## 页面清单

| 文件 | 页面 | 说明 |
|------|------|------|
| `index.html` | P01 首页 | 工作背景、对话输入、一键分析 |
| `result.html` | P02 分析结果 | 风险等级、六维卡片、复制、追问、免责 |
| `history.html` | P03 历史记录 | 本地列表、删除、清空 |
| `overview.html` | 总览 | 三页 iframe 平铺 |

## 可点击流程演示

```
P01 输入对话 → 一键分析（Loading）→ P02 结果
                    ↓
              一键复制 / 追问 / 再分析
                    ↓
P03 历史记录 ← 右上角入口 → 点击条目回看 P02
```

### 关键交互验证点

- [x] 对话为空时按钮 disabled + Toast
- [x] 非对话/辱骂内容拒答（输入「傻逼」或单字测试）
- [x] 分析 Loading 态
- [x] P02 RiskBanner 风险色（低/中/高）
- [x] 六维结果卡片 + 一键复制 Toast
- [x] 追问最多 3 轮
- [x] 底部固定免责声明
- [x] 历史预置 2 条 + 删除确认 + 清空全部

## 关键组件清单（生产需实现）

| 组件 | 原型位置 | 生产组件名建议 |
|------|---------|---------------|
| PageHeader | index.html | `PageHeader` |
| SectionCard | 各页卡片 | `SectionCard` |
| FieldPicker | index.html | `CulturePicker` / ADM Picker |
| TaggedTextArea | index.html | `TaggedTextArea` |
| QuickTagChips | index.html | `FocusQuickTags` |
| GradientButton | index.html | `AnalyzeButton` |
| RiskBanner | result.html | `RiskBanner`（签名质感锚点） |
| ResultCoachCard | result.html | `ResultCoachCard` |
| CopyButton | result.html | `CopyButton` |
| FollowUpBar | result.html | `FollowUpBar` |
| DisclaimerBar | result.html | `DisclaimerBar` |
| HistoryItem | history.html | `HistoryListItem` |

## Mock 数据结构

```javascript
// localStorage: boss-decoder-history
{
  id: string,
  created_at: ISO8601,
  request: {
    department: string | null,
    position: string | null,
    company_culture: 'wolf' | 'gentle' | ... | 'unknown',
    conversation: string,
    user_focus: string | null,
  },
  result: AnalyzeResult | RefusalResult,
  follow_ups: { question: string, answer: string }[],
}

// AnalyzeResult
{
  risk_level: 'low' | 'medium' | 'high',
  risk_reason: string,
  literal_translation: string,
  potential_meanings: string[],
  suggested_reply: string,
  not_suggested_replies: string[],
  follow_up_questions: string[],
  disclaimer: string,
}
```

## 真实 API 对接位置

| 功能 | API |
|------|-----|
| 一键分析 | `POST /api/v1/analyze` |
| 追问 | `POST /api/v1/follow-up` |

历史记录 MVP 仅 localStorage，无后端接口。

## 生产必须实现的视觉效果

- P01 粉紫渐变背景 + 用户指定首页布局（参考 `.sdd/tmp/home-page-design-ref.png`）
- P02 **RiskBanner** 左侧 4px 风险色条 + 等级大字（签名细节）
- 紫粉渐变主按钮 + disabled 灰态
- 必填/选填标签色
- P02 底部固定免责声明（不可关闭）

## 仅为原型展示的效果

- `mockAnalyze()` 代替 DeepSeek API
- localStorage 代替服务端
- 原生 `<select>` 代替 ADM Picker
- 装饰气泡用 CSS 实现

## 设计参考

- Design Spec：`.sdd/tmp/ui-design-spec.md`
- Visual Research：`.sdd/tmp/visual-research.md`
- 首页设计稿：`.sdd/tmp/home-page-design-ref.png`
