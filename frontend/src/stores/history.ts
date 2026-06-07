import type { AnalysisRecord } from '../types'
import { HISTORY_SEED_RECORDS } from '../mocks/historySeed'

export const HISTORY_STORAGE_KEY = 'boss-decoder-history'
export const HISTORY_MAX_RECORDS = 50

export function applyFifoLimit(records: AnalysisRecord[]): AnalysisRecord[] {
  return records.slice(0, HISTORY_MAX_RECORDS)
}

export function getHistoryRecords(): AnalysisRecord[] {
  if (typeof localStorage === 'undefined') return []
  try {
    const raw = localStorage.getItem(HISTORY_STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as AnalysisRecord[]
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export function saveHistoryRecords(records: AnalysisRecord[]): void {
  if (typeof localStorage === 'undefined') return
  localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(applyFifoLimit(records)))
}

export function getHistoryRecordById(id: string): AnalysisRecord | null {
  return getHistoryRecords().find((r) => r.id === id) ?? null
}

export function addHistoryRecord(record: AnalysisRecord): void {
  if (record.result.refused) return
  const list = getHistoryRecords().filter((r) => r.id !== record.id)
  list.unshift(record)
  saveHistoryRecords(list)
}

export function updateHistoryRecord(record: AnalysisRecord): void {
  if (record.result.refused) return
  const list = getHistoryRecords()
  const index = list.findIndex((r) => r.id === record.id)
  if (index === -1) {
    addHistoryRecord(record)
    return
  }
  list[index] = record
  saveHistoryRecords(list)
}

export function deleteHistoryRecord(id: string): void {
  saveHistoryRecords(getHistoryRecords().filter((r) => r.id !== id))
}

export function clearHistoryRecords(): void {
  saveHistoryRecords([])
}

export function seedHistoryIfEmpty(): void {
  if (getHistoryRecords().length > 0) return
  saveHistoryRecords([...HISTORY_SEED_RECORDS])
}

export function summarizeConversation(text: string): string {
  const oneLine = text.replace(/\s+/g, ' ').trim()
  if (oneLine.length <= 30) return oneLine
  return `${oneLine.slice(0, 30)}…`
}

export function formatHistoryTime(iso: string): string {
  const d = new Date(iso)
  const now = new Date()
  const isToday = d.toDateString() === now.toDateString()
  const yesterday = new Date(now)
  yesterday.setDate(yesterday.getDate() - 1)
  const isYesterday = d.toDateString() === yesterday.toDateString()
  const time = d.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })
  if (isToday) return `今天 ${time}`
  if (isYesterday) return `昨天 ${time}`
  return `${d.toLocaleDateString('zh-CN', { month: 'numeric', day: 'numeric' })} ${time}`
}
