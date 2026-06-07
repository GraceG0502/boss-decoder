/**
 * Mock 数据：POST /api/v1/analyze
 * 字段严格对齐 docs/api-contracts.md
 */

import type { AnalyzeRequest, AnalyzeResponseData } from '../types'

const DISCLAIMER = '基于文本的沟通辅助分析，非读心，非对真实想法的准确判断。'

const BOSS_PERSONALITY_LABELS: Record<string, string> = {
  unknown: '不太确定',
  direct: '直接果断',
  reserved: '含蓄内敛',
  detail: '细节控',
  emotional: '情绪多变',
  micromanage: '事无巨细',
  delegating: '放权型',
  diplomatic: '圆滑世故',
}

const CULTURE_LABELS: Record<string, string> = {
  wolf: '狼性文化',
  gentle: '温和协作',
  bureaucratic: '体制官僚',
  startup: '创业扁平',
  foreign: '外企规范',
  traditional: '传统家族/民企',
  internet: '互联网大厂',
  unknown: '不太确定',
}

/**
 * 客户端前置校验（与原型 common.js 中的 validateConversation 保持一致）
 */
export function validateConversation(text: string): {
  ok: boolean
  code?: string
  message?: string
} {
  const trimmed = text.trim()
  if (!trimmed) {
    return { ok: false, code: 'empty', message: '请先输入对话记录' }
  }

  const abusive = /傻逼|去死|废物|滚/
  if (abusive.test(trimmed)) {
    return {
      ok: false,
      code: 'abusive',
      message: '抱歉，我无法分析包含辱骂或攻击性内容的内容。请修改后重试',
    }
  }

  const hasDialogue =
    /老板[：:]/i.test(trimmed) ||
    /领导[：:]/i.test(trimmed) ||
    (trimmed.includes('：') && trimmed.split('\n').length >= 2)
  const isShortNoise = trimmed.length < 8 && !hasDialogue

  if (isShortNoise || (!hasDialogue && trimmed.length < 30)) {
    return {
      ok: false,
      code: 'not_conversation',
      message:
        '这看起来不是一段对话记录。请粘贴你与老板的真实聊天记录（可用「老板：」「我：」标注）',
    }
  }

  return { ok: true }
}

/**
 * Mock analyze 响应生成（对齐 api-contracts.md AnalyzeResult）
 */
export function mockAnalyzeResponse(request: AnalyzeRequest): AnalyzeResponseData {
  const validation = validateConversation(request.conversation)
  if (!validation.ok) {
    return {
      refused: true,
      reason_code: validation.code as 'not_conversation' | 'abusive' | 'illegal',
      message: validation.message!,
    }
  }

  const culture = CULTURE_LABELS[request.company_culture] || '不太确定'
  const personality =
    BOSS_PERSONALITY_LABELS[request.boss_personality || 'unknown'] || '不太确定'
  const userFocus = request.user_focus?.trim() || ''
  const focusAnswer = userFocus
    ? `针对「${userFocus}」：单从这段文字无法给出确定结论，但老板的模糊指令或许在试探你的主动性；建议你先用澄清式回复确认方向，再结合后续反馈判断。`
    : null
  const focusQuestion = userFocus
    ? `关于你提到的「${userFocus}」，是否有需要我特别留意的信号？`
    : ''

  return {
    refused: false,
    risk_level: 'medium',
    risk_reason: `对话中存在模糊指令，可能涉及主动性试探；在「${culture}」语境下且老板性格偏「${personality}」时，需留意是否被期待自行补齐判断。`,
    focus_answer: focusAnswer,
    literal_translation: '老板没有给出明确修改点，而是把判断和推进的责任转回给你。',
    potential_meanings: [
      '可能希望你先输出自己的理解和方案，减少来回确认',
      '或许当前不便细聊，想先看你的思路是否对齐',
      `在「${culture}」环境下，也可能是在考察责任心与推进能力`,
    ],
    suggested_reply:
      '收到。我先按现有信息整理一版思路，把关键假设和待确认点列清楚，今晚前发您过目。您看这样可以吗？',
    not_suggested_replies: [
      '「那具体改哪里？」——可能显得缺乏主观判断',
      '只回复「好的」不再跟进——或许会被认为不够主动',
      '直接推回给老板决策——在部分文化中风险较高',
    ],
    follow_up_questions: [
      '您希望我优先确认的是大方向还是细节？',
      '有没有需要对齐的时间节点或参考标准？',
      focusQuestion || '目前是否有需要我重点关注的优先级？',
    ].filter(Boolean),
    disclaimer: DISCLAIMER,
  }
}
