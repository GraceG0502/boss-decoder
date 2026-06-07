/**
 * boss-decoder 原型公共逻辑 — 仅用于设计验证
 * 生产实现：React + Ant Design Mobile + 真实 API
 */

const STORAGE_KEY = 'boss-decoder-history';
const DISCLAIMER = '基于文本的沟通辅助分析，非读心，非对真实想法的准确判断。';

const CULTURE_LABELS = {
  wolf: '狼性文化',
  gentle: '温和协作',
  bureaucratic: '体制官僚',
  startup: '创业扁平',
  foreign: '外企规范',
  traditional: '传统家族/民企',
  internet: '互联网大厂',
  unknown: '不太确定',
};

const RISK_LABELS = { low: '低', medium: '中', high: '高' };

function showToast(message, duration = 2000) {
  let el = document.getElementById('global-toast');
  if (!el) {
    el = document.createElement('div');
    el.id = 'global-toast';
    el.className = 'toast';
    document.body.appendChild(el);
  }
  el.textContent = message;
  el.classList.add('show');
  clearTimeout(el._timer);
  el._timer = setTimeout(() => el.classList.remove('show'), duration);
}

function getHistory() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
  } catch {
    return [];
  }
}

function saveHistory(records) {
  const trimmed = records.slice(0, 50);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(trimmed));
}

function addHistoryRecord(record) {
  const list = getHistory();
  list.unshift(record);
  saveHistory(list);
}

function seedHistoryIfEmpty() {
  if (getHistory().length > 0) return;
  const samples = [
    {
      id: 'seed-1',
      created_at: new Date(Date.now() - 3600000).toISOString(),
      request: {
        department: '产品部',
        position: '产品经理',
        company_culture: 'internet',
        conversation: '老板：这个需求你先再看看吧\n我：好的，哪里需要调整吗？\n老板：你自己先判断一下',
        user_focus: '老板是不是不满意？',
      },
      result: {
        refused: false,
        risk_level: 'medium',
        risk_reason: '「你自己先判断一下」可能是在试探你的主动性，也或许是在回避给出明确方向。',
        literal_translation: '老板没有直接说哪里不对，而是让你自己先想清楚再回应。',
        potential_meanings: [
          '可能希望你先拿出判断和方案，而不是反复追问细节',
          '或许老板此刻没时间细聊，想先看你的理解是否到位',
          '在互联网文化语境下，也可能是在考察你的 ownership',
        ],
        suggested_reply: '收到。我先梳理两个方向：一是按现有理解推进并标注假设；二是列出待确认点今晚同步您。您看哪种方式更合适？',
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
        conversation: '老板：辛苦了',
        user_focus: null,
      },
      result: {
        refused: false,
        risk_level: 'low',
        risk_reason: '简短问候，在温和协作文化中通常无额外施压含义。',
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
  ];
  saveHistory(samples);
}

function uuid() {
  return 'id-' + Date.now() + '-' + Math.random().toString(36).slice(2, 8);
}

function validateConversation(text) {
  const trimmed = text.trim();
  if (!trimmed) return { ok: false, code: 'empty', message: '请先输入你与老板的对话记录' };

  const abusive = /傻逼|去死|废物|滚/;
  if (abusive.test(trimmed)) {
    return { ok: false, code: 'abusive', message: '抱歉，我无法分析包含辱骂或攻击性内容的内容。请修改后重试' };
  }

  const hasDialogue =
    /老板[：:]/i.test(trimmed) ||
    /领导[：:]/i.test(trimmed) ||
    (trimmed.includes('：') && trimmed.split('\n').length >= 2);
  const isShortNoise = trimmed.length < 8 && !hasDialogue;

  if (isShortNoise || (!hasDialogue && trimmed.length < 30)) {
    return {
      ok: false,
      code: 'not_conversation',
      message: '这看起来不是一段对话记录。请粘贴你与老板的真实聊天记录（可用「老板：」「我：」标注）',
    };
  }

  return { ok: true };
}

/**
 * Mock: POST /api/v1/analyze
 */
async function mockAnalyze(request) {
  await new Promise((r) => setTimeout(r, 1400));

  const validation = validateConversation(request.conversation);
  if (!validation.ok) {
    return { refused: true, reason_code: validation.code, message: validation.message };
  }

  const culture = CULTURE_LABELS[request.company_culture] || '不太确定';
  const focus = request.user_focus ? `用户特别关注：${request.user_focus}` : '';

  return {
    refused: false,
    risk_level: 'medium',
    risk_reason: '对话中存在模糊指令，可能涉及主动性试探；在「' + culture + '」语境下需留意是否被期待自行补齐判断。',
    literal_translation: '老板没有给出明确修改点，而是把判断和推进的责任转回给你。',
    potential_meanings: [
      '可能希望你先输出自己的理解和方案，减少来回确认',
      '或许当前不便细聊，想先看你的思路是否对齐',
      '在「' + culture + '」环境下，也可能是在考察责任心与推进能力',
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
      focus ? '关于您提到的顾虑，是否有我特别需要留意的信号？' : '目前是否有需要我重点关注的优先级？',
    ].filter(Boolean),
    disclaimer: DISCLAIMER,
  };
}

function formatTime(iso) {
  const d = new Date(iso);
  const now = new Date();
  const isToday = d.toDateString() === now.toDateString();
  const yesterday = new Date(now);
  yesterday.setDate(yesterday.getDate() - 1);
  const isYesterday = d.toDateString() === yesterday.toDateString();
  const time = d.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' });
  if (isToday) return '今天 ' + time;
  if (isYesterday) return '昨天 ' + time;
  return d.toLocaleDateString('zh-CN', { month: 'numeric', day: 'numeric' }) + ' ' + time;
}

function summarizeConversation(text) {
  const line = text.split('\n').find((l) => /老板|领导/.test(l)) || text.split('\n')[0] || '';
  return line.slice(0, 36) + (line.length > 36 ? '…' : '');
}

if (typeof window !== 'undefined') {
  window.BossDecoder = {
    STORAGE_KEY,
    DISCLAIMER,
    CULTURE_LABELS,
    RISK_LABELS,
    showToast,
    getHistory,
    saveHistory,
    addHistoryRecord,
    seedHistoryIfEmpty,
    uuid,
    validateConversation,
    mockAnalyze,
    formatTime,
    summarizeConversation,
  };
}
