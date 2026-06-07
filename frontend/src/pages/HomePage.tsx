import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button, TextArea, Toast } from 'antd-mobile'
import FloatingSelect from '../components/FloatingSelect'
import type {
  BossPersonality,
  CompanyCulture,
  AnalyzeRequest,
  AnalysisRecord,
  RefusalReasonCode,
} from '../types'
import { analyzeConversation } from '../services/analyze'
import { validateConversation } from '../mocks/analyze'
import { addHistoryRecord } from '../stores/history'
import './HomePage.css'

const DEPARTMENT_OPTIONS = [
  { label: '选填', value: '' },
  { label: '产品部', value: '产品部' },
  { label: '技术部', value: '技术部' },
  { label: '运营部', value: '运营部' },
  { label: '市场部', value: '市场部' },
  { label: '销售部', value: '销售部' },
  { label: '人力资源部', value: '人力资源部' },
  { label: '财务部', value: '财务部' },
  { label: '其他', value: '其他' },
]

const POSITION_OPTIONS = [
  { label: '选填', value: '' },
  { label: '实习生', value: '实习生' },
  { label: '专员', value: '专员' },
  { label: '主管', value: '主管' },
  { label: '经理', value: '经理' },
  { label: '总监', value: '总监' },
  { label: '其他', value: '其他' },
]

const CULTURE_OPTIONS = [
  { label: '不太确定', value: 'unknown' },
  { label: '狼性文化', value: 'wolf' },
  { label: '温和协作', value: 'gentle' },
  { label: '体制官僚', value: 'bureaucratic' },
  { label: '创业扁平', value: 'startup' },
  { label: '外企规范', value: 'foreign' },
  { label: '传统家族/民企', value: 'traditional' },
  { label: '互联网大厂', value: 'internet' },
]

const BOSS_PERSONALITY_OPTIONS = [
  { label: '不太确定', value: 'unknown' },
  { label: '直接果断', value: 'direct' },
  { label: '含蓄内敛', value: 'reserved' },
  { label: '细节控', value: 'detail' },
  { label: '情绪多变', value: 'emotional' },
  { label: '事无巨细', value: 'micromanage' },
  { label: '放权型', value: 'delegating' },
  { label: '圆滑世故', value: 'diplomatic' },
]

// 快捷标签（对齐原型）
const QUICK_TAGS = [
  '老板是不是不满意？',
  '我该怎么回复？',
  '这是不是在暗示我做错了？',
  '这是在甩锅吗？',
  '我需要再确认什么？',
]

export default function HomePage() {
  const navigate = useNavigate()

  const [department, setDepartment] = useState<string>('')
  const [position, setPosition] = useState<string>('')
  const [culture, setCulture] = useState<CompanyCulture>('unknown')
  const [bossPersonality, setBossPersonality] = useState<BossPersonality>('unknown')
  const [conversation, setConversation] = useState<string>('')
  const [focus, setFocus] = useState<string>('')
  const [loading, setLoading] = useState(false)
  const [activeSelect, setActiveSelect] = useState<string | null>(null)

  const handleQuickTag = (text: string) => {
    setFocus((prev) => (prev ? prev + ' ' + text : text))
  }

  const handleAnalyze = async () => {
    const trimmed = conversation.trim()

    // 空对话拦截 + Toast
    if (!trimmed) {
      Toast.show({ content: '请先输入对话记录', position: 'center' })
      return
    }

    const request: AnalyzeRequest = {
      department: department || null,
      position: position || null,
      company_culture: culture,
      boss_personality: bossPersonality,
      conversation: trimmed,
      user_focus: focus.trim() || null,
    }

    const makeRecord = (result: AnalysisRecord['result']): AnalysisRecord => ({
      id: `id-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      created_at: new Date().toISOString(),
      request,
      result,
      follow_ups: [],
    })

    // 客户端前置校验 → 跳转拒答结果页
    const validation = validateConversation(trimmed)
    if (!validation.ok) {
      const record = makeRecord({
        refused: true,
        reason_code: (validation.code || 'not_conversation') as RefusalReasonCode,
        message: validation.message!,
      })
      navigate('/result', { state: { record } })
      return
    }

    setLoading(true)

    try {
      const result = await analyzeConversation(request)
      const record = makeRecord(result)

      if (!result.refused) {
        addHistoryRecord(record)
      }

      navigate('/result', { state: { record } })
    } catch (error) {
      console.error('分析失败:', error)
      Toast.show({ content: '分析失败，请稍后重试', position: 'center' })
    } finally {
      setLoading(false)
    }
  }

  // 空对话时不用 disabled 属性（需触发 Toast），只用样式类；loading 时才真正禁用
  const isEmpty = !conversation.trim()
  const isDisabled = loading

  return (
    <div className="page-container home-page">
      <button
        type="button"
        className="history-hit-area"
        onClick={() => navigate('/history')}
        aria-label="历史记录"
      />

      <div className="page-content">
        {/* 工作背景卡片 */}
        <div className="section-card section-card--bg">
          <div className="section-title">
            <span className="section-icon icon-briefcase">💼</span>
            工作背景
          </div>
          <div className="field-row">
            <div className="field">
              <label className="field-label">
                <span className="label-dot label-dot--green" aria-hidden />
                部门
              </label>
              <FloatingSelect
                selectKey="department"
                activeKey={activeSelect}
                onActiveChange={setActiveSelect}
                options={DEPARTMENT_OPTIONS}
                value={department}
                onChange={setDepartment}
                placeholder="选填"
              />
            </div>
            <div className="field">
              <label className="field-label">
                <span className="label-dot label-dot--blue" aria-hidden />
                职位
              </label>
              <FloatingSelect
                selectKey="position"
                activeKey={activeSelect}
                onActiveChange={setActiveSelect}
                options={POSITION_OPTIONS}
                value={position}
                onChange={setPosition}
                placeholder="选填"
              />
            </div>
          </div>
          <div className="field field-full">
            <label className="field-label">
              <span className="label-dot label-dot--orange" aria-hidden />
              公司文化
            </label>
            <FloatingSelect
              selectKey="culture"
              activeKey={activeSelect}
              onActiveChange={setActiveSelect}
              options={CULTURE_OPTIONS}
              value={culture}
              onChange={(v) => setCulture(v as CompanyCulture)}
              placeholder="不太确定"
            />
          </div>
          <div className="field field-full">
            <label className="field-label">
              <span className="label-dot label-dot--purple" aria-hidden />
              老板性格
            </label>
            <FloatingSelect
              selectKey="bossPersonality"
              activeKey={activeSelect}
              onActiveChange={setActiveSelect}
              options={BOSS_PERSONALITY_OPTIONS}
              value={bossPersonality}
              onChange={(v) => setBossPersonality(v as BossPersonality)}
              placeholder="不太确定"
            />
          </div>
        </div>

        {/* 对话内容卡片 */}
        <div className="section-card section-card--chat">
          <div className="section-title-row">
            <div className="section-title">
              <span className="section-icon icon-chat">💬</span>
              对话内容
            </div>
            <span className="section-deco section-deco--pencil" aria-hidden>
              ✏️
            </span>
          </div>

          <div className="field-block field-block--chat">
            <div className="field-block-header">
              <label>输入聊天记录</label>
              <span className="tag tag-required">必填</span>
            </div>
            <div className="textarea-wrap">
              <TextArea
                placeholder={`示例：\n老板：这个需求你先再看看吧\n我：好的，哪里需要调整吗？\n老板：你自己先判断一下`}
                value={conversation}
                onChange={setConversation}
                maxLength={1000}
                rows={5}
                showCount
              />
            </div>
          </div>

          <div className="field-block field-block--focus">
            <div className="field-block-header">
              <label>你想知道什么</label>
              <span className="tag tag-optional">选填</span>
              <span className="field-block-deco" aria-hidden>
                ❓
              </span>
            </div>
            <div className="textarea-wrap textarea-wrap--sm">
              <TextArea
                placeholder={`老板是不是不满意？\n我该怎么回复？\n这是不是在暗示我做错了？`}
                value={focus}
                onChange={setFocus}
                maxLength={500}
                rows={3}
                showCount
              />
            </div>
            <div className="quick-tags">
              {QUICK_TAGS.map((text, idx) => (
                <button
                  key={idx}
                  type="button"
                  className="chip"
                  onClick={() => handleQuickTag(text)}
                >
                  {text}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* 一键分析按钮 */}
      <div className="cta-wrap">
        <Button
          block
          size="large"
          className={isEmpty && !loading ? 'btn-gradient btn-disabled-style' : 'btn-gradient'}
          disabled={isDisabled}
          loading={loading}
          onClick={handleAnalyze}
        >
          <span>✨</span> 一键分析
        </Button>
      </div>
    </div>
  )
}
