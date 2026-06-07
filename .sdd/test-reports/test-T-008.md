# 测试报告：T-008 E2E 回归与启动文档

**测试时间**：2026-06-07  
**Tester**：Agent 自动验收

## 结果：PASS（API + 构建）；UI 全流程待用户门禁确认

## 交付物

| 产物 | 状态 |
|------|------|
| `docs/startup.md` | 已创建 |
| 全链路 API 回归 | 已通过（live LLM） |
| 前端 type-check / lint / build | 已通过 |
| 后端 pytest 16 | 已通过 |

## API 级 E2E 回归

| 场景 | 结果 |
|------|------|
| 分析主路径 | PASS |
| 拒答：非对话 | PASS（42201） |
| 拒答：辱骂 | PASS（42202） |
| 追问 3 轮 | PASS |
| 追问第 4 轮拦截 | PASS（40001） |
| `/health` llm_mode 与配置一致 | PASS（live） |

## 用户门禁 UI 检查清单（请在浏览器确认）

- [ ] 首页分析 → 结果页（真实 LLM 内容）
- [ ] 复制建议回复 Toast
- [ ] 追问 3 轮 + 第 4 轮 Toast 上限
- [ ] 历史列表 / 只读回看 / 删除 / 清空
- [ ] 拒答不入历史；再分析回流首页

## 说明

- DeepSeek Key 已配置，`llm_mode: live`，真实 LLM 联调已通过 API 层验收
- pytest 使用 `conftest` 强制 Mock LLM，保证 CI 不依赖外网
