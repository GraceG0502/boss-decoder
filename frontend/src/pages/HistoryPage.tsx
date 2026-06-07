import { useCallback, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Dialog, Toast } from 'antd-mobile'
import HistoryListItem from '../components/HistoryListItem'
import type { AnalysisRecord } from '../types'
import {
  clearHistoryRecords,
  deleteHistoryRecord,
  getHistoryRecords,
  seedHistoryIfEmpty,
} from '../stores/history'
import './HistoryPage.css'

export default function HistoryPage() {
  const navigate = useNavigate()
  const [records, setRecords] = useState<AnalysisRecord[]>(() => {
    seedHistoryIfEmpty()
    return getHistoryRecords().filter((r) => !r.result.refused)
  })

  const refresh = useCallback(() => {
    setRecords(getHistoryRecords().filter((r) => !r.result.refused))
  }, [])

  const confirmDelete = (id: string) => {
    Dialog.confirm({
      title: '确认删除',
      content: '确定删除这条记录吗？',
      confirmText: '删除',
      cancelText: '取消',
      onConfirm: () => {
        deleteHistoryRecord(id)
        refresh()
        Toast.show({ content: '已删除', position: 'center' })
      },
    })
  }

  const confirmClearAll = () => {
    Dialog.confirm({
      title: '清空历史',
      content: '确定清空全部历史记录吗？此操作不可恢复。',
      confirmText: '清空',
      cancelText: '取消',
      onConfirm: () => {
        clearHistoryRecords()
        refresh()
        Toast.show({ content: '已清空', position: 'center' })
      },
    })
  }

  const openRecord = (record: AnalysisRecord) => {
    navigate(`/result?id=${encodeURIComponent(record.id)}&readonly=1`)
  }

  return (
    <div className="page-container history-page">
      <nav className="history-navbar">
        <button type="button" className="nav-back" onClick={() => navigate('/')}>
          ← 返回
        </button>
        <span className="nav-title">历史记录</span>
        <button type="button" className="nav-action" onClick={() => navigate('/')}>
          新分析
        </button>
      </nav>

      <div className="history-content">
        {records.length === 0 ? (
          <div className="history-empty">
            <p>还没有分析记录</p>
            <button type="button" className="btn-gradient" onClick={() => navigate('/')}>
              去分析
            </button>
          </div>
        ) : (
          <>
            <div className="history-list">
              {records.map((record) => (
                <HistoryListItem
                  key={record.id}
                  record={record}
                  onOpen={openRecord}
                  onDelete={confirmDelete}
                />
              ))}
            </div>
            <button type="button" className="btn-clear-all" onClick={confirmClearAll}>
              清空全部历史
            </button>
          </>
        )}
      </div>
    </div>
  )
}
