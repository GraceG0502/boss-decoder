import { useEffect, useRef } from 'react'
import './FloatingSelect.css'

export type SelectOption = {
  label: string
  value: string
}

type FloatingSelectProps = {
  selectKey: string
  activeKey: string | null
  onActiveChange: (key: string | null) => void
  options: SelectOption[]
  value: string
  onChange: (value: string) => void
  placeholder?: string
}

export default function FloatingSelect({
  selectKey,
  activeKey,
  onActiveChange,
  options,
  value,
  onChange,
  placeholder = '选填',
}: FloatingSelectProps) {
  const open = activeKey === selectKey
  const wrapRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const onDoc = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        onActiveChange(null)
      }
    }
    document.addEventListener('mousedown', onDoc)
    return () => document.removeEventListener('mousedown', onDoc)
  }, [open, onActiveChange])

  const display = options.find((o) => o.value === value)?.label ?? placeholder

  return (
    <div className={`floating-select ${open ? 'is-open' : ''}`} ref={wrapRef}>
      <button
        type="button"
        className="picker-trigger"
        aria-expanded={open}
        onClick={() => onActiveChange(open ? null : selectKey)}
      >
        <span className="picker-trigger-text">{display}</span>
      </button>
      {open && (
        <div className="floating-select-panel" role="listbox">
          {options.map((opt) => (
            <button
              key={opt.value || '__empty__'}
              type="button"
              role="option"
              aria-selected={opt.value === value}
              className={`floating-select-option ${opt.value === value ? 'active' : ''}`}
              onClick={() => {
                onChange(opt.value)
                onActiveChange(null)
              }}
            >
              {opt.label}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
