// TypeScript type definitions (aligned with docs/api-contracts.md)

/** 公司文化 */
export type CompanyCulture =
  | 'wolf'
  | 'gentle'
  | 'bureaucratic'
  | 'startup'
  | 'foreign'
  | 'traditional'
  | 'internet'
  | 'unknown'

/** 老板性格 */
export type BossPersonality =
  | 'unknown'
  | 'direct'
  | 'reserved'
  | 'detail'
  | 'emotional'
  | 'micromanage'
  | 'delegating'
  | 'diplomatic'

/** 沟通风险等级 */
export type RiskLevel = 'low' | 'medium' | 'high'

/** 拒答原因 */
export type RefusalReasonCode = 'empty' | 'not_conversation' | 'abusive' | 'illegal'

/** 分析请求 */
export interface AnalyzeRequest {
  department: string | null
  position: string | null
  company_culture: CompanyCulture
  boss_personality: BossPersonality
  conversation: string
  user_focus: string | null
}

/** 分析成功结果 */
export interface AnalyzeResult {
  refused: false
  risk_level: RiskLevel
  risk_reason: string
  focus_answer: string | null
  literal_translation: string
  potential_meanings: string[]
  suggested_reply: string
  not_suggested_replies: string[]
  follow_up_questions: string[]
  disclaimer: string
}

/** 拒答结果 */
export interface RefusalResult {
  refused: true
  reason_code: RefusalReasonCode
  message: string
}

/** 分析接口响应 data 联合类型 */
export type AnalyzeResponseData = AnalyzeResult | RefusalResult

/** 追问请求 */
export interface FollowUpRequest {
  analysis_context: {
    request: AnalyzeRequest
    result: AnalyzeResult
  }
  question: string
  round: number
}

/** 追问响应 */
export interface FollowUpResponse {
  answer: string
  updated_follow_up_questions: string[] | null
  round: number
  max_rounds: number
}

/** 统一响应格式 */
export interface ApiResponse<T> {
  code: number
  message: string
  data: T | null
}

/** 历史记录 */
export interface AnalysisRecord {
  id: string
  created_at: string
  request: AnalyzeRequest
  result: AnalyzeResponseData
  follow_ups: Array<{
    question: string
    answer: string
    round: number
  }>
}
