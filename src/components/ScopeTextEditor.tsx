import { useRef, useState, type ReactNode } from 'react'
import { togglePrefix } from '../lib/scope'
import { ConfirmDialog } from './ConfirmDialog'

interface Props {
  value: string
  onChange: (v: string) => void
  /** Replaces the text with the original wording. */
  onReset: () => void
  resetMessage: string
  /** Buttons at the bottom of the screen. */
  footer: ReactNode
}

/** One plain text box for the scope of work, with Heading, Bullet and Reset buttons. */
export function ScopeTextEditor({ value, onChange, onReset, resetMessage, footer }: Props) {
  const ta = useRef<HTMLTextAreaElement>(null)
  const [confirmReset, setConfirmReset] = useState(false)

  const apply = (prefix: '## ' | '- ') => {
    const el = ta.current
    if (!el) return
    const r = togglePrefix(value, el.selectionStart, el.selectionEnd, prefix)
    onChange(r.text)
    requestAnimationFrame(() => {
      el.focus()
      el.setSelectionRange(r.start, r.end)
    })
  }

  const tool = 'btn-outline !min-h-10 flex-1 text-sm'
  return (
    <>
      <main className="flex flex-1 flex-col gap-2 px-4 pt-3">
        <div className="flex gap-2">
          <button className={tool} onMouseDown={(ev) => ev.preventDefault()} onClick={() => apply('## ')}>
            Heading
          </button>
          <button className={tool} onMouseDown={(ev) => ev.preventDefault()} onClick={() => apply('- ')}>
            • Bullet
          </button>
          <button className={tool} onClick={() => setConfirmReset(true)}>
            Reset
          </button>
        </div>

        <textarea
          ref={ta}
          aria-label="Scope of work text"
          className="min-h-[46vh] w-full flex-1 resize-none rounded-lg border border-line bg-surface p-3 text-[16px] leading-relaxed outline-none focus:border-gold"
          value={value}
          spellCheck
          onChange={(ev) => onChange(ev.target.value)}
        />

        <div className="rounded-lg bg-chip px-3 py-2 text-xs leading-relaxed text-muted">
          <b className="text-fg">How it prints</b>
          <br />
          <b className="text-fg">## text</b> = section heading · <b className="text-fg">- text</b> = bullet
          <br />A line ending with <b className="text-fg">:</b> prints bold · a blank line adds space
        </div>

        <div className="safe-bottom sticky bottom-0 z-10 -mx-4 mt-auto flex gap-2 border-t border-line bg-bg px-4 pt-3">{footer}</div>
      </main>

      {confirmReset ? (
        <ConfirmDialog
          title="Reset to standard text?"
          confirmLabel="Reset"
          onCancel={() => setConfirmReset(false)}
          onConfirm={() => {
            setConfirmReset(false)
            onReset()
          }}
        >
          <p>{resetMessage}</p>
        </ConfirmDialog>
      ) : null}
    </>
  )
}
