import { useState, useEffect } from 'react'
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { Toast } from 'antd-mobile'
import type { AnalysisRecord } from '../types'
import { getHistoryRecordById } from '../stores/history'
import './ResultPage.css'

const RISK_LABELS: Record<string, string> = {
  low: '低',
  medium: '中',
  high: '高',
}

function RiskStars({ level }: { level: string }) {
  const count = level === 'high' ? 3 : level === 'medium' ? 2 : 1
  return (
    <div className="risk-stars" aria-label={`沟通风险${RISK_LABELS[level] || '中'}`}>
      {'⭐'.repeat(count)}
    </div>
  )
}

export default function ResultPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const [searchParams] = useSearchParams()
  const historyId = searchParams.get('id')
  const [record, setRecord] = useState<AnalysisRecord | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const stateRecord = location.state?.record as AnalysisRecord | undefined

    if (historyId) {
      const timer = setTimeout(() => {
        const fromHistory = getHistoryRecordById(historyId)
        if (!fromHistory || fromHistory.result.refused) {
          navigate('/')
          return
        }
        setRecord(fromHistory)
        setLoading(false)
      }, 0)
      return () => clearTimeout(timer)
    }

    if (!stateRecord?.result) {
      navigate('/')
      return
    }

    const timer = setTimeout(() => {
      setRecord(stateRecord)
      setLoading(false)
    }, 400)

    return () => clearTimeout(timer)
  }, [historyId, location.state, navigate])

  const handleCopy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text)
      Toast.show({ content: '已复制到剪贴板', position: 'center' })
    } catch {
      Toast.show({ content: '复制失败，请手动选择文本', position: 'center' })
    }
  }

  // Loading 态
  if (loading) {
    return (
      <div className="page-container result-page">
        <nav className="navbar">
          <button type="button" className="nav-back" onClick={() => navigate('/')}>
            ← 返回
          </button>
          <span className="nav-title">分析结果</span>
          <button type="button" className="nav-action" onClick={() => navigate('/history')}>
            历史
          </button>
        </nav>

        <div id="loading-state">
          <div className="risk-banner medium" style={{ opacity: 0.6 }}>
            <div className="skeleton h-lg" style={{ width: '100%', height: '56px', margin: 0 }}></div>
          </div>
          <div className="result-card">
            <div className="skeleton h-md"></div>
          </div>
          <div className="result-card">
            <div className="skeleton h-md"></div>
          </div>
          <div className="result-card">
            <div className="skeleton h-md"></div>
          </div>
        </div>

        <footer className="disclaimer-bar">
          基于文本的沟通辅助分析，非读心，非对真实想法的准确判断。
        </footer>
      </div>
    )
  }

  if (!record) {
    return null
  }

  const { result } = record

  // 拒答态
  if (result.refused) {
    return (
      <div className="page-container result-page">
        <nav className="navbar">
          <button type="button" className="nav-back" onClick={() => navigate('/')}>
            ← 返回
          </button>
          <span className="nav-title">分析结果</span>
          <button type="button" className="nav-action" onClick={() => navigate('/history')}>
            历史
          </button>
        </nav>

        <div id="refusal-state">
          <div className="refusal-box">
            <div className="icon">⚠️</div>
            <p>{result.message}</p>
            <button
              type="button"
              className="btn-gradient"
              style={{ maxWidth: '240px', margin: '0 auto' }}
              onClick={() => navigate('/')}
            >
              返回修改
            </button>
          </div>
        </div>

        <footer className="disclaimer-bar">
          基于文本的沟通辅助分析，非读心，非对真实想法的准确判断。
        </footer>
      </div>
    )
  }

  // 成功分析结果
  return (
    <div className="page-container result-page">
      <nav className="navbar">
        <button type="button" className="nav-back" onClick={() => navigate('/')}>
          ← 返回
        </button>
        <span className="nav-title">分析结果</span>
        <button type="button" className="nav-action" onClick={() => navigate('/history')}>
          历史
        </button>
      </nav>

      <div id="result-state">
        <div className={`risk-banner ${result.risk_level}`}>
          <div className="risk-header">
            <span className="risk-label">沟通风险</span>
            <RiskStars level={result.risk_level} />
          </div>
          <p className="risk-reason">{result.risk_reason}</p>
        </div>

        {record.request.user_focus?.trim() && result.focus_answer && (
          <div className="result-card">
            <div className="result-card-header">
              <div className="result-card-title">
                <span className="result-card-icon icon-focus">焦</span>
                你想知道的
              </div>
            </div>
            <div className="focus-question">「{record.request.user_focus.trim()}」</div>
            <div className="result-body">{result.focus_answer}</div>
          </div>
        )}

        <div className="result-card">
          <div className="result-card-header">
            <div className="result-card-title">
              <span className="result-card-icon icon-translate">译</span>
              直白翻译
            </div>
          </div>
          <div className="result-body">{result.literal_translation}</div>
        </div>

        <div className="result-card">
          <div className="result-card-header">
            <div className="result-card-title">
              <span className="result-card-icon icon-meaning">潜</span>
              潜在含义
            </div>
          </div>
          <div className="result-body">
            <ul>
              {result.potential_meanings.map((m, i) => (
                <li key={i}>{m}</li>
              ))}
            </ul>
          </div>
        </div>

        <div className="result-card">
          <div className="result-card-header">
            <div className="result-card-title">
              <span className="result-card-icon icon-suggest">议</span>
              建议回复
            </div>
            <button
              type="button"
              className="btn-copy"
              onClick={() => handleCopy(result.suggested_reply)}
            >
              一键复制
            </button>
          </div>
          <div className="result-body">{result.suggested_reply}</div>
        </div>

        <div className="result-card">
          <div className="result-card-header">
            <div className="result-card-title">
              <span className="result-card-icon icon-avoid">禁</span>
              不建议回复
            </div>
          </div>
          <div className="result-body">
            <ul>
              {result.not_suggested_replies.map((m, i) => (
                <li key={i}>{m}</li>
              ))}
            </ul>
          </div>
        </div>

        <footer className="disclaimer-bar result-footer-readonly">
          基于文本的沟通辅助分析，非读心，非对真实想法的准确判断。
        </footer>
      </div>
    </div>
  )
}
