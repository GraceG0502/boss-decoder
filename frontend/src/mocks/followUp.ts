/**
 * Mock 数据：POST /api/v1/follow-up
 * 字段严格对齐 docs/api-contracts.md
 */

import type { FollowUpRequest, FollowUpResponse } from '../types'

/**
 * Mock follow-up 响应生成（对齐 api-contracts.md FollowUpResponse）
 */
export function mockFollowUpResponse(request: FollowUpRequest): FollowUpResponse {
  const { question, round } = request

  const answer = `针对「${question}」：从现有文本看，尚无法确定单一结论。建议结合后续老板反馈再判断；如需回复，可优先用澄清式问法确认优先级与期望。`

  return {
    answer,
    updated_follow_up_questions: null,
    round,
    max_rounds: 3,
  }
}
