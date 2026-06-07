import { SwipeAction } from 'antd-mobile'
import type { AnalysisRecord } from '../types'
import { formatHistoryTime, summarizeConversation } from '../stores/history'
import './HistoryListItem.css'

const RISK_LABELS: Record<string, string> = {
  low: '低',
  medium: '中',
  high: '高',
}

type HistoryListItemProps = {
  record: AnalysisRecord
  onOpen: (record: AnalysisRecord) => void
  onDelete: (id: string) => void
}

export default function HistoryListItem({ record, onOpen, onDelete }: HistoryListItemProps) {
  const level = record.result.refused ? 'medium' : record.result.risk_level

  return (
    <SwipeAction
      rightActions={[
        {
          key: 'delete',
          text: '删除',
          color: 'danger',
          onClick: () => onDelete(record.id),
        },
      ]}
    >
      <button
        type="button"
        className="history-item"
        onClick={() => onOpen(record)}
        onContextMenu={(e) => {
          e.preventDefault()
          onDelete(record.id)
        }}
      >
        <div className="history-meta">
          <span className={`risk-dot ${level}`} aria-hidden />
          <span className="history-risk-label">{RISK_LABELS[level] || '中'}</span>
          <span className="history-time">{formatHistoryTime(record.created_at)}</span>
        </div>
        <div className="history-summary">{summarizeConversation(record.request.conversation)}</div>
      </button>
    </SwipeAction>
  )
}
