import { useRef, useState, type ReactNode } from 'react'

interface Action {
  label: string
  className: string
  onClick: () => void
}

interface Props {
  children: ReactNode
  actions: Action[]
  onOpen: () => void
  /** Accessible name for the row, e.g. "Suresh Garu, B6-103" */
  label: string
}

const ACTION_W = 76

/**
 * List row that reveals actions when swiped left (touch or mouse drag).
 * The "⋯" button does the same for people who prefer a tap, and for keyboards.
 */
export function SwipeRow({ children, actions, onOpen, label }: Props) {
  const reveal = ACTION_W * actions.length
  const [x, setX] = useState(0)
  const [dragging, setDragging] = useState(false)
  const start = useRef<{ px: number; py: number; x0: number } | null>(null)
  const moved = useRef(false)
  const locked = useRef<'h' | 'v' | null>(null)

  const onDown = (e: React.PointerEvent) => {
    start.current = { px: e.clientX, py: e.clientY, x0: x }
    moved.current = false
    locked.current = null
  }
  const onMove = (e: React.PointerEvent) => {
    const s = start.current
    if (!s) return
    const dx = e.clientX - s.px
    const dy = e.clientY - s.py
    if (!locked.current && (Math.abs(dx) > 6 || Math.abs(dy) > 6)) {
      locked.current = Math.abs(dx) > Math.abs(dy) ? 'h' : 'v'
    }
    if (locked.current !== 'h') return
    moved.current = true
    setDragging(true)
    ;(e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId)
    setX(Math.max(-reveal, Math.min(0, s.x0 + dx)))
  }
  const onUp = () => {
    if (!start.current) return
    start.current = null
    setDragging(false)
    if (moved.current) setX((cur) => (cur < -reveal / 2 ? -reveal : 0))
  }

  const open = x < 0
  return (
    <div className="relative overflow-hidden rounded-lg border border-line bg-surface">
      <div className="absolute inset-y-0 right-0 flex" style={{ width: reveal }}>
        {actions.map((a) => (
          <button
            key={a.label}
            tabIndex={open ? 0 : -1}
            className={`flex-1 text-xs font-medium ${a.className}`}
            onClick={() => {
              setX(0)
              a.onClick()
            }}
          >
            {a.label}
          </button>
        ))}
      </div>
      <div
        className="relative flex items-stretch bg-surface"
        style={{ transform: `translateX(${x}px)`, transition: dragging ? 'none' : 'transform 0.18s ease-out', touchAction: 'pan-y' }}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
      >
        <button
          className="min-w-0 flex-1 px-3 py-3 text-left"
          aria-label={`Open ${label}`}
          onClick={() => {
            if (moved.current) return
            if (open) setX(0)
            else onOpen()
          }}
        >
          {children}
        </button>
        <button
          aria-label={`More actions for ${label}`}
          className="flex w-10 items-center justify-center text-lg text-muted"
          onClick={() => setX(open ? 0 : -reveal)}
        >
          ⋯
        </button>
      </div>
    </div>
  )
}
