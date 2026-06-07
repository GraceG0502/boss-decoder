import type { AnalysisRecord } from '../types'

const DISCLAIMER = '基于文本的沟通辅助分析，非读心，非对真实想法的准确判断。'

export const HISTORY_SEED_RECORDS: AnalysisRecord[] = [
  {
    id: 'seed-1',
    created_at: new Date(Date.now() - 3600000).toISOString(),
    request: {
      department: '产品部',
      position: '产品经理',
      company_culture: 'internet',
      boss_personality: 'reserved',
      conversation:
        '老板：这个需求你先再看看吧\n我：好的，哪里需要调整吗？\n老板：你自己先判断一下',
      user_focus: '老板是不是不满意？',
    },
    result: {
      refused: false,
      risk_level: 'medium',
      risk_reason:
        '「你自己先判断一下」可能是在试探你的主动性，也或许是在回避给出明确方向。',
      focus_answer:
        '单从这段文字无法断定老板一定不满意，但模糊指令或许在试探你的主动性；建议你先用澄清式回复确认方向，再观察后续反馈。',
      literal_translation: '老板没有直接说哪里不对，而是让你自己先想清楚再回应。',
      potential_meanings: [
        '可能希望你先拿出判断和方案，而不是反复追问细节',
        '或许老板此刻没时间细聊，想先看你的理解是否到位',
        '在互联网文化语境下，也可能是在考察你的 ownership',
      ],
      suggested_reply:
        '收到。我先梳理两个方向：一是按现有理解推进并标注假设；二是列出待确认点今晚同步您。您看哪种方式更合适？',
      not_suggested_replies: [
        '「那到底要改哪里？」——容易显得被动',
        '「好的」然后不再跟进——可能被认为缺乏主动性',
      ],
      follow_up_questions: [
        '您希望我优先确认的是方向还是细节？',
        '有没有可以参考的对标或边界？',
      ],
      disclaimer: DISCLAIMER,
    },
    follow_ups: [],
  },
  {
    id: 'seed-2',
    created_at: new Date(Date.now() - 86400000).toISOString(),
    request: {
      department: null,
      position: '专员',
      company_culture: 'gentle',
      boss_personality: 'diplomatic',
      conversation: '老板：辛苦了',
      user_focus: null,
    },
    result: {
      refused: false,
      risk_level: 'low',
      risk_reason: '简短问候，在温和协作文化中通常无额外施压含义。',
      focus_answer: null,
      literal_translation: '老板在表达对你工作的认可或礼貌性关心。',
      potential_meanings: [
        '可能仅是礼貌收尾，无需过度解读',
        '或许暗示近期工作量被注意到，可适当简短回应',
      ],
      suggested_reply: '谢谢老板关心！项目按计划推进中，有进展随时同步。',
      not_suggested_replies: ['「你也辛苦了」过于随意（视关系而定）'],
      follow_up_questions: [],
      disclaimer: DISCLAIMER,
    },
    follow_ups: [],
  },
]
