import type { ReactNode } from 'react'
import { Sheet } from './Sheet'

interface Props {
  title: string
  children: ReactNode
  confirmLabel: string
  /** Red button for destructive actions. */
  danger?: boolean
  /** Optional third choice, e.g. "Keep both". */
  altLabel?: string
  onAlt?: () => void
  onConfirm: () => void
  onCancel: () => void
}

export function ConfirmDialog({ title, children, confirmLabel, danger, altLabel, onAlt, onConfirm, onCancel }: Props) {
  return (
    <Sheet title={title} onClose={onCancel}>
      <div className="mb-4 text-sm text-muted">{children}</div>
      <div className="flex flex-col gap-2">
        <button className={danger ? 'btn-danger' : 'btn-primary'} onClick={onConfirm}>
          {confirmLabel}
        </button>
        {altLabel && onAlt ? (
          <button className="btn-outline" onClick={onAlt}>
            {altLabel}
          </button>
        ) : null}
        <button className="btn-outline" onClick={onCancel}>
          Cancel
        </button>
      </div>
    </Sheet>
  )
}
