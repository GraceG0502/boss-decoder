import { describe, expect, it } from 'vitest'
import type { AnalysisRecord } from '../types'
import { applyFifoLimit, HISTORY_MAX_RECORDS } from './history'

function makeRecord(id: string): AnalysisRecord {
  return {
    id,
    created_at: new Date().toISOString(),
    request: {
      department: null,
      position: null,
      company_culture: 'unknown',
      boss_personality: 'unknown',
      conversation: '老板：测试\n我：好的',
      user_focus: null,
    },
    result: {
      refused: false,
      risk_level: 'low',
      risk_reason: '测试',
      focus_answer: null,
      literal_translation: '测试',
      potential_meanings: ['测试'],
      suggested_reply: '测试',
      not_suggested_replies: ['测试'],
      follow_up_questions: [],
      disclaimer: '测试',
    },
    follow_ups: [],
  }
}

describe('history store', () => {
  it('applyFifoLimit keeps at most 50 records', () => {
    const records = Array.from({ length: 55 }, (_, i) => makeRecord(`id-${i}`))
    const trimmed = applyFifoLimit(records)
    expect(trimmed).toHaveLength(HISTORY_MAX_RECORDS)
    expect(trimmed[0].id).toBe('id-0')
    expect(trimmed[49].id).toBe('id-49')
  })
})
