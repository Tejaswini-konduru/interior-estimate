import type { ReactNode } from 'react'

/** A whole row that toggles a space on or off. */
export function SwitchRow({
  label,
  hint,
  checked,
  onChange,
}: {
  label: string
  hint?: string
  checked: boolean
  onChange: (v: boolean) => void
}) {
  return (
    <button
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="flex min-h-12 w-full items-center justify-between gap-3 rounded-lg border border-line bg-surface px-3 text-left"
    >
      <span className="min-w-0">
        <span className="block text-[15px]">{label}</span>
        {hint ? <span className="block text-[11px] text-muted">{hint}</span> : null}
      </span>
      <span className={`relative h-6 w-11 shrink-0 rounded-full transition ${checked ? 'bg-gold' : 'bg-line'}`} aria-hidden="true">
        <span
          className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${checked ? 'left-[22px]' : 'left-0.5'}`}
        />
      </span>
    </button>
  )
}

/** − count + control used for bedrooms and bathrooms. */
export function StepperRow({
  label,
  hint,
  value,
  min = 0,
  max = 99,
  onChange,
}: {
  label: string
  hint?: string
  value: number
  min?: number
  max?: number
  onChange: (v: number) => void
}) {
  const btn = 'flex h-10 w-10 items-center justify-center rounded-lg border border-line bg-chip text-xl disabled:opacity-40'
  return (
    <div className="flex min-h-12 items-center justify-between gap-3 rounded-lg border border-line bg-surface px-3 py-1">
      <span className="min-w-0">
        <span className="block text-[15px]">{label}</span>
        {hint ? <span className="block text-[11px] text-muted">{hint}</span> : null}
      </span>
      <span className="flex items-center gap-1.5">
        <button className={btn} aria-label={`Fewer ${label.toLowerCase()}`} disabled={value <= min} onClick={() => onChange(value - 1)}>
          −
        </button>
        <span className="num flex h-10 min-w-10 items-center justify-center rounded-lg bg-ink px-2 text-[15px] font-medium text-gold" aria-live="polite">
          {value}
        </span>
        <button className={btn} aria-label={`More ${label.toLowerCase()}`} disabled={value >= max} onClick={() => onChange(value + 1)}>
          +
        </button>
      </span>
    </div>
  )
}

/** Sticky bar at the bottom of a screen for totals and the main button. */
export function Footer({ children }: { children: ReactNode }) {
  return (
    <div className="safe-bottom sticky bottom-0 z-10 -mx-4 mt-auto flex flex-col gap-2 border-t border-line bg-bg px-4 pt-3">
      {children}
    </div>
  )
}

export function TotalBar({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between rounded-lg bg-chip px-3 py-2 text-sm">
      <span>{label}</span>
      <b className="num text-lg font-medium text-brand">{value}</b>
    </div>
  )
}
