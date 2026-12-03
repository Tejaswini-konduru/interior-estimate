import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { updateEstimate } from '../db'
import { sectionA, sectionB } from '../lib/calc'
import { formatINR, formatNumber } from '../lib/format'
import { newId } from '../lib/id'
import { parseNum } from '../lib/unitForm'
import type { AddOn, Estimate } from '../types'
import { AddOnSheet } from '../components/AddOnSheet'
import { Footer, TotalBar } from '../components/Controls'
import { EstimateShell } from '../components/EstimateShell'
import { Header } from '../components/Header'
import { SavedBadge } from '../components/SavedBadge'
import { useStep } from '../hooks/useStep'

/** Amount box: keeps what is being typed, saves each change, right-aligned so the column lines up. */
function AmountInput({ value, name, onChange }: { value: number; name: string; onChange: (n: number) => void }) {
  const [text, setText] = useState(String(value))
  const [focused, setFocused] = useState(false)
  return (
    <input
      className="field num w-28 shrink-0 text-right"
      inputMode="decimal"
      autoComplete="off"
      aria-label={`Amount for ${name}`}
      value={focused ? text : formatNumber(value)}
      onFocus={() => {
        setText(String(value))
        setFocused(true)
      }}
      onBlur={() => setFocused(false)}
      onChange={(ev) => {
        setText(ev.target.value)
        const n = parseNum(ev.target.value)
        onChange(n === undefined || n < 0 ? 0 : Math.round(n))
      }}
    />
  )
}

function AddOnsInner({ e }: { e: Estimate }) {
  const navigate = useNavigate()
  useStep(e, 4, undefined)
  const [sheet, setSheet] = useState<'new' | AddOn | null>(null)

  const patch = (id: string, p: Partial<AddOn>) =>
    updateEstimate(e.id, (cur) => ({ ...cur, addOns: cur.addOns.map((a) => (a.id === id ? { ...a, ...p } : a)) }))

  const enabledCount = e.addOns.filter((a) => a.enabled).length
  const b = sectionB(e.addOns)
  const a = sectionA(e.rooms)

  const goNext = async () => {
    await updateEstimate(e.id, (cur) => ({ ...cur, currentStep: 5, currentRoomId: undefined }))
    navigate(`/estimate/${e.id}/summary`)
  }

  return (
    <div className="app-frame">
      <Header title="Add-ons" back={`/estimate/${e.id}/rooms`} right={<SavedBadge step={4} />} />
      <main className="flex flex-1 flex-col gap-2 px-4 pt-4">
        <p className="text-xs text-muted">
          Section B. Switch on what applies; only switched-on items are added to the total and shown in the PDF. Tap a name to edit it.
        </p>

        <div className="flex items-center justify-between px-1 text-[11px] uppercase tracking-wide text-muted">
          <span>Item</span>
          <span>Amount (₹)</span>
        </div>

        <ul className="flex flex-col gap-2">
          {e.addOns.map((x) => (
            <li key={x.id} className={`flex items-center gap-2 rounded-lg border bg-surface p-2 ${x.enabled ? 'border-gold' : 'border-line'}`}>
              <button
                role="switch"
                aria-checked={x.enabled}
                aria-label={`Include ${x.name}`}
                onClick={() => patch(x.id, { enabled: !x.enabled })}
                className="flex h-11 w-12 shrink-0 items-center justify-center"
              >
                <span className={`relative h-6 w-11 rounded-full transition ${x.enabled ? 'bg-gold' : 'bg-line'}`} aria-hidden="true">
                  <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${x.enabled ? 'left-[22px]' : 'left-0.5'}`} />
                </span>
              </button>
              <button className="min-w-0 flex-1 py-1 text-left" onClick={() => setSheet(x)} aria-label={`Edit ${x.name}`}>
                <span className={`block text-[14px] leading-snug ${x.enabled ? '' : 'text-muted'}`}>
                  {x.name}
                  {x.custom ? <span className="badge-custom ml-1.5 align-middle">Custom</span> : null}
                </span>
                {x.description ? <span className="mt-0.5 line-clamp-2 block text-[11px] text-muted">{x.description}</span> : null}
              </button>
              <div className={x.enabled ? '' : 'opacity-50'}>
                <AmountInput value={x.amount} name={x.name} onChange={(n) => patch(x.id, { amount: n })} />
              </div>
            </li>
          ))}
        </ul>

        <button className="flex min-h-11 w-full items-center justify-center rounded-lg border border-dashed border-line text-sm" onClick={() => setSheet('new')}>
          + Add custom add-on
        </button>

        <Footer>
          <div className="flex items-baseline justify-between px-1 text-xs text-muted">
            <span>Section A (rooms)</span>
            <span className="num">{formatNumber(a)}</span>
          </div>
          <TotalBar label={`Section B · ${enabledCount} selected (₹)`} value={formatINR(b).replace('₹', '')} />
          <button className="btn-primary" onClick={goNext}>
            Continue to summary
          </button>
        </Footer>
      </main>

      {sheet ? (
        <AddOnSheet
          addOn={sheet === 'new' ? undefined : sheet}
          onClose={() => setSheet(null)}
          onDelete={
            sheet !== 'new'
              ? () => {
                  const id = sheet.id
                  updateEstimate(e.id, (cur) => ({ ...cur, addOns: cur.addOns.filter((x) => x.id !== id) }))
                  setSheet(null)
                }
              : undefined
          }
          onSave={(v) => {
            if (sheet === 'new') {
              updateEstimate(e.id, (cur) => ({
                ...cur,
                addOns: [...cur.addOns, { id: newId(), name: v.name, description: v.description || undefined, amount: v.amount, enabled: true, custom: true }],
              }))
            } else {
              patch(sheet.id, { name: v.name, description: v.description || undefined, amount: v.amount })
            }
            setSheet(null)
          }}
        />
      ) : null}
    </div>
  )
}

export default function AddOns() {
  const { id } = useParams()
  return <EstimateShell id={id!}>{(e) => <AddOnsInner e={e} />}</EstimateShell>
}
