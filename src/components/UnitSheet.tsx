import { useRef, useState } from 'react'
import { formatINR } from '../lib/format'
import {
  convertMeasure,
  emptyForm,
  formCalc,
  formFromUnit,
  formToUnit,
  getLastMeasure,
  parseNum,
  rememberMeasure,
  toInches,
  suggestionsFor,
  validateForm,
  type UnitForm,
} from '../lib/unitForm'
import type { PricingMode, Room, Unit } from '../types'
import { Sheet } from './Sheet'

interface Props {
  room: Room
  /** Editing this unit; omit to add a new one. */
  unit?: Unit
  /** Pre-filled from a quick pick. */
  preset?: { name: string; mode: PricingMode }
  /** Last per-sft rate used in this estimate. */
  lastRate?: number
  onSave: (unit: Unit, addAnother: boolean) => void
  onDelete?: () => void
  onClose: () => void
}

const MODES: { id: PricingMode; label: string }[] = [
  { id: 'per_sft', label: 'Per sft' },
  { id: 'fixed', label: 'Fixed price' },
  { id: 'qty_price', label: 'Qty × price' },
]

function NumField({
  label,
  value,
  onChange,
  hint,
}: {
  label: string
  value: string
  onChange: (v: string) => void
  hint?: string
}) {
  return (
    <label className="min-w-0 flex-1">
      <span className="mb-1 block text-xs text-muted">{label}</span>
      <input
        className="field num"
        inputMode="decimal"
        autoComplete="off"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-label={label}
      />
      {hint ? <span className="mt-0.5 block text-[10px] text-muted">{hint}</span> : null}
    </label>
  )
}

const MEASURES: { id: 'ft' | 'in'; label: string }[] = [
  { id: 'ft', label: 'Feet' },
  { id: 'in', label: 'Inches' },
]

function MeasureToggle({ value, onChange }: { value: 'ft' | 'in'; onChange: (m: 'ft' | 'in') => void }) {
  return (
    <div>
      <p className="mb-1.5 text-xs text-muted">Measure in</p>
      <div role="radiogroup" aria-label="Measure in" className="grid grid-cols-2 gap-1 rounded-lg bg-chip p-1 text-sm">
        {MEASURES.map((m) => (
          <button
            key={m.id}
            role="radio"
            aria-checked={value === m.id}
            onClick={() => onChange(m.id)}
            className={`min-h-10 rounded-md px-1 ${value === m.id ? 'bg-ink font-medium text-gold' : 'text-muted'}`}
          >
            {m.label}
          </button>
        ))}
      </div>
    </div>
  )
}

/** Add or edit one unit: name, pricing mode, size, rate, units, with the price shown live. */
export function UnitSheet({ room, unit, preset, lastRate, onSave, onDelete, onClose }: Props) {
  const initial = (): UnitForm => {
    if (unit) return formFromUnit(unit)
    const f = emptyForm(lastRate, getLastMeasure())
    return preset ? { ...f, name: preset.name, mode: preset.mode } : f
  }
  const [f, setF] = useState<UnitForm>(initial)
  const [tried, setTried] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const top = useRef<HTMLDivElement>(null)

  const set = <K extends keyof UnitForm>(k: K, v: UnitForm[K]) => setF((cur) => ({ ...cur, [k]: v }))
  const calc = formCalc(f)
  const error = validateForm(f)
  const suggestions = suggestionsFor(room)

  const save = (another: boolean) => {
    setTried(true)
    if (error) return
    const saved = formToUnit(f, unit?.id)
    if (f.mode !== 'qty_price') rememberMeasure(f.measure)
    onSave(saved, another)
    if (another) {
      // Start the next unit: keep the mode and the rate just used, clear the rest.
      const rate = f.mode === 'per_sft' ? parseNum(f.rate) : lastRate
      setF({ ...emptyForm(rate, f.measure), mode: f.mode })
      setTried(false)
      top.current?.scrollIntoView({ block: 'start' })
    }
  }

  const sftCalculated = formCalc({ ...f, sftManual: false }).sft
  const rate = parseNum(f.rate) ?? 0
  const hIn = toInches(parseNum(f.height), f.measure)
  const wIn = toInches(parseNum(f.width), f.measure)
  const inchesText = hIn && wIn ? `${hIn} in × ${wIn} in (converted to inches)` : ''
  const qty = parseNum(f.qty) ?? 1

  return (
    <Sheet title={unit ? 'Edit unit' : `Add unit · ${room.name}`} onClose={onClose}>
      <div ref={top} className="flex flex-col gap-3">
        <label>
          <span className="mb-1 block text-xs text-muted">Unit name</span>
          <input
            className={`field ${tried && !f.name.trim() ? 'border-danger' : ''}`}
            value={f.name}
            maxLength={80}
            autoComplete="off"
            placeholder="e.g. Wardrobe"
            onChange={(e) => set('name', e.target.value)}
          />
        </label>

        {!unit && suggestions.length > 0 ? (
          <div>
            <p className="mb-1.5 text-xs text-muted">Quick picks</p>
            <div className="flex flex-wrap gap-2">
              {suggestions.map((s) => (
                <button
                  key={s.name}
                  className={`min-h-10 rounded-lg border px-3 text-sm ${f.name === s.name ? 'border-ink bg-ink text-gold' : 'border-line bg-chip'}`}
                  onClick={() => setF((cur) => ({ ...cur, name: s.name, mode: s.mode }))}
                >
                  {s.name}
                </button>
              ))}
            </div>
          </div>
        ) : null}

        <div>
          <p className="mb-1.5 text-xs text-muted">Pricing mode</p>
          <div role="radiogroup" aria-label="Pricing mode" className="grid grid-cols-3 gap-1 rounded-lg bg-chip p-1 text-sm">
            {MODES.map((m) => (
              <button
                key={m.id}
                role="radio"
                aria-checked={f.mode === m.id}
                onClick={() => set('mode', m.id)}
                className={`min-h-10 rounded-md px-1 ${f.mode === m.id ? 'bg-ink font-medium text-gold' : 'text-muted'}`}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>

        {f.mode === 'per_sft' ? (
          <>
            {f.sftManual ? null : (
              <>
                <MeasureToggle value={f.measure} onChange={(m) => setF((cur) => convertMeasure(cur, m))} />
                <div className="flex gap-3">
                  <NumField label={`Height (${f.measure})`} value={f.height} onChange={(v) => set('height', v)} />
                  <NumField label={`Width (${f.measure})`} value={f.width} onChange={(v) => set('width', v)} />
                </div>
                {f.measure === 'ft' ? <p className="-mt-1.5 text-[11px] text-muted">Decimals are fine, for example 8.25 ft</p> : null}
              </>
            )}
            <div className="flex gap-3">
              <NumField label="Rate per sft (₹)" value={f.rate} onChange={(v) => set('rate', v)} />
              <NumField label="Units" value={f.qty} onChange={(v) => set('qty', v)} />
            </div>
            <button
              role="switch"
              aria-checked={f.sftManual}
              onClick={() =>
                setF((cur) => (cur.sftManual ? { ...cur, sftManual: false } : { ...cur, sftManual: true, sft: cur.sft || String(sftCalculated || '') }))
              }
              className="flex min-h-12 w-full items-center justify-between gap-3 rounded-lg border border-line bg-surface px-3 text-left"
            >
              <span>
                <span className="block text-[15px]">Edit sft manually</span>
                <span className="block text-[11px] text-muted">
                  {f.sftManual ? 'Height and width are hidden; the sft below is used' : `Calculated ${sftCalculated}, enter your own`}
                </span>
              </span>
              <span className={`relative h-6 w-11 shrink-0 rounded-full transition ${f.sftManual ? 'bg-gold' : 'bg-line'}`} aria-hidden="true">
                <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${f.sftManual ? 'left-[22px]' : 'left-0.5'}`} />
              </span>
            </button>
            {f.sftManual ? <NumField label="SFT" value={f.sft} onChange={(v) => set('sft', v)} /> : null}
          </>
        ) : null}

        {f.mode === 'qty_price' ? (
          <div className="flex gap-3">
            <NumField label="Units" value={f.qty} onChange={(v) => set('qty', v)} />
            <NumField label="Price per unit (₹)" value={f.rate} onChange={(v) => set('rate', v)} />
          </div>
        ) : null}

        {f.mode === 'fixed' ? (
          <>
            <div className="flex gap-3">
              <NumField label="Price (₹)" value={f.fixedPrice} onChange={(v) => set('fixedPrice', v)} />
              <NumField label="Units (shown in PDF)" value={f.qty} onChange={(v) => set('qty', v)} />
            </div>
            <MeasureToggle value={f.measure} onChange={(m) => setF((cur) => convertMeasure(cur, m))} />
            <div className="flex gap-3">
              <NumField label={`Height (${f.measure}), optional`} value={f.height} onChange={(v) => set('height', v)} />
              <NumField label={`Width (${f.measure}), optional`} value={f.width} onChange={(v) => set('width', v)} />
            </div>
          </>
        ) : null}

        <label>
          <span className="mb-1 block text-xs text-muted">Note (optional)</span>
          <input className="field" value={f.note} maxLength={120} placeholder="e.g. Full height, 2 loft doors" onChange={(e) => set('note', e.target.value)} />
        </label>

        {unit && onDelete ? (
          confirmDelete ? (
            <div className="flex flex-col gap-2 rounded-lg border border-danger p-3">
              <p className="text-sm">Delete “{unit.name}”? This cannot be undone.</p>
              <div className="flex gap-2">
                <button className="btn-danger" onClick={onDelete}>
                  Delete
                </button>
                <button className="btn-outline" onClick={() => setConfirmDelete(false)}>
                  Keep
                </button>
              </div>
            </div>
          ) : (
            <button className="btn-outline text-danger" onClick={() => setConfirmDelete(true)}>
              Delete unit
            </button>
          )
        ) : null}

        {/* Price and Save stay pinned to the bottom of the sheet while the form scrolls. */}
        <div className="sticky bottom-0 -mx-4 -mb-[max(16px,env(safe-area-inset-bottom))] flex flex-col gap-2 border-t border-line bg-surface px-4 pb-[max(12px,env(safe-area-inset-bottom))] pt-3">
          <div className="rounded-lg bg-chip px-3 py-2 text-sm" aria-live="polite">
            {f.mode === 'per_sft' ? (
              <div className="flex justify-between gap-2 text-xs text-muted">
                <span>
                  {f.sftManual ? 'Manual sft' : f.measure === 'ft' ? `${f.height || 0} × ${f.width || 0}` : `${f.height || 0} × ${f.width || 0} ÷ 144`} ={' '}
                  <b className="num text-fg">{calc.sft} sft</b>
                </span>
                <span className="num">
                  × ₹{rate.toLocaleString('en-IN')} × {qty}
                </span>
              </div>
            ) : null}
            {f.mode === 'per_sft' && !f.sftManual && f.measure === 'ft' && inchesText ? (
              <div className="num text-[11px] text-muted">PDF shows: {inchesText}</div>
            ) : null}
            {f.mode === 'qty_price' ? (
              <div className="num text-xs text-muted">
                {qty} × ₹{rate.toLocaleString('en-IN')}
              </div>
            ) : null}
            <div className="flex items-baseline justify-between">
              <span>Price</span>
              <span className="num text-2xl font-medium text-brand">{formatINR(calc.price)}</span>
            </div>
          </div>

          {tried && error ? (
            <p role="alert" className="text-xs text-danger">
              {error}
            </p>
          ) : null}

          <div className={unit ? '' : 'grid grid-cols-2 gap-2'}>
            <button className="btn-primary" onClick={() => save(false)}>
              Save unit
            </button>
            {!unit ? (
              <button className="btn-outline text-sm" onClick={() => save(true)}>
                Save and add another
              </button>
            ) : null}
          </div>
        </div>
      </div>
    </Sheet>
  )
}
