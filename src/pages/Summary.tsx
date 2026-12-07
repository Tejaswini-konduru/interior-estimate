import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { listEstimates, updateEstimate } from '../db'
import { estimateTotals, roomTotal } from '../lib/calc'
import { downloadEstimateFile } from '../lib/estimateFile'
import { formatINR, formatNumber } from '../lib/format'
import { generatePdf, saveOrSharePdf, uniqueBaseName } from '../lib/pdfShare'
import { parseNum } from '../lib/unitForm'
import { DEFAULT_SCOPE_TEXT, isEditedScope } from '../lib/scope'
import { useStandardScope } from '../lib/settings'
import type { Estimate } from '../types'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { EstimateShell } from '../components/EstimateShell'
import { Header } from '../components/Header'
import { StageControl } from '../finance/StageControl'
import { SavedBadge } from '../components/SavedBadge'
import { SwitchRow } from '../components/Controls'
import { useStep } from '../hooks/useStep'

type DiscountType = 'none' | 'amount' | 'percent'

function Row({ label, value, strong, red }: { label: string; value: string; strong?: boolean; red?: boolean }) {
  return (
    <div className={`flex items-baseline justify-between gap-3 py-1.5 ${strong ? 'font-medium' : ''}`}>
      <span>{label}</span>
      <span className={`num ${red ? 'text-brand' : ''}`}>{value}</span>
    </div>
  )
}

/** Number box that keeps what is typed and saves valid values as they are entered. */
function NumBox({ label, value, suffix, onCommit }: { label: string; value: number | undefined; suffix?: string; onCommit: (n: number | undefined) => void }) {
  const [text, setText] = useState(value ? String(value) : '')
  const [focused, setFocused] = useState(false)
  return (
    <label className="block">
      <span className="mb-1 block text-xs text-muted">{label}</span>
      <div className="flex items-center gap-2">
        <input
          className="field num"
          inputMode="decimal"
          autoComplete="off"
          aria-label={label}
          value={focused ? text : value ? String(value) : ''}
          onFocus={() => {
            setText(value ? String(value) : '')
            setFocused(true)
          }}
          onBlur={() => setFocused(false)}
          onChange={(ev) => {
            setText(ev.target.value)
            const n = parseNum(ev.target.value)
            onCommit(n === undefined || n < 0 ? undefined : n)
          }}
        />
        {suffix ? <span className="text-sm text-muted">{suffix}</span> : null}
      </div>
    </label>
  )
}

function SummaryInner({ e }: { e: Estimate }) {
  const navigate = useNavigate()
  useStep(e, 5, undefined)
  const t = estimateTotals(e)
  const [note, setNote] = useState<string | null>(null)
  const [confirmFinal, setConfirmFinal] = useState(false)
  const [confirmEdit, setConfirmEdit] = useState(false)
  const isFinal = e.status === 'final'
  const { id, customerName, projectName, houseNo, date } = e
  const standard = useStandardScope()
  const scopeEdited = standard !== undefined && isEditedScope(e.scopeText ?? DEFAULT_SCOPE_TEXT, standard)

  const type: DiscountType = e.discount ? e.discount.type : 'none'
  const set = (p: Partial<Estimate>) => updateEstimate(e.id, (cur) => ({ ...cur, ...p }))

  const setType = (next: DiscountType) =>
    set({ discount: next === 'none' ? undefined : { type: next, value: type === next ? (e.discount?.value ?? 0) : 0 } })

  const usedRooms = e.rooms.filter((r) => r.units.length > 0)
  const overDiscount = t.discountAmount > t.grand
  const [baseName, setBaseName] = useState(() => uniqueBaseName(e, []))
  const [busy, setBusy] = useState(false)
  const fileName = `${baseName}.pdf`

  // Another estimate on this device with the same name gets the date added to its file name.
  useEffect(() => {
    let live = true
    listEstimates().then((all) => live && setBaseName(uniqueBaseName({ id, customerName, projectName, houseNo, date }, all)))
    return () => {
      live = false
    }
  }, [id, customerName, projectName, houseNo, date])

  const savePdf = async () => {
    setBusy(true)
    setNote(null)
    try {
      const bytes = await generatePdf(e)
      const r = await saveOrSharePdf(bytes, fileName)
      setNote(r === 'cancelled' ? null : r === 'shared' ? 'PDF shared.' : `Saved ${fileName} to your downloads.`)
    } catch {
      setNote('Could not create the PDF. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  const markFinal = async () => {
    await updateEstimate(e.id, (cur) => ({ ...cur, status: 'final', currentStep: 5 }))
    navigate('/open')
  }

  return (
    <div className="app-frame">
      <Header title="Summary" back={`/estimate/${e.id}/addons`} right={<SavedBadge step={5} />} />
      <main className="flex flex-1 flex-col gap-4 px-4 pb-6 pt-4">
        <div className="text-sm">
          <p className="font-medium">
            {e.customerName} · {e.houseNo}
          </p>
          <p className="text-xs text-muted">{e.projectName}</p>
        </div>

        <StageControl e={e} />

        {isFinal ? (
          <div className="flex items-center justify-between gap-3 rounded-lg border border-gold bg-chip px-3 py-2 text-sm">
            <span>
              <span className="badge-final mr-2">Final</span>View only
            </span>
            <button className="btn-outline !min-h-9 !w-auto px-3 text-sm" onClick={() => setConfirmEdit(true)}>
              Edit estimate
            </button>
          </div>
        ) : null}

        <section aria-label="Totals" className="rounded-lg border border-line bg-surface px-3 py-2 text-sm">
          <p className="pt-1 text-[11px] uppercase tracking-wide text-muted">Section A · Rooms</p>
          {usedRooms.length === 0 ? <p className="py-1.5 text-xs text-muted">No rooms with units yet.</p> : null}
          {usedRooms.map((r) => (
            <Row key={r.id} label={r.name} value={formatNumber(roomTotal(r))} />
          ))}
          <div className="border-t border-line">
            <Row label="Total A" value={formatNumber(t.a)} strong />
          </div>
          <p className="pt-2 text-[11px] uppercase tracking-wide text-muted">Section B · Add-ons</p>
          <Row label={`${e.addOns.filter((a) => a.enabled).length} items`} value={formatNumber(t.b)} />
          <div className="border-t border-line">
            <Row label="Total B" value={formatNumber(t.b)} strong />
          </div>
          <div className="border-t-2 border-brand">
            <Row label="A + B" value={formatNumber(t.grand)} strong red />
          </div>
          {t.discountAmount > 0 ? <Row label="Discount" value={`− ${formatNumber(t.discountAmount)}`} /> : null}
          {t.discountAmount > 0 ? <Row label="After discount" value={formatNumber(t.afterDiscount)} /> : null}
          {t.gstAmount > 0 ? <Row label={`GST ${e.gstPercent}%`} value={formatNumber(t.gstAmount)} /> : null}
          {t.discountAmount > 0 || t.gstAmount > 0 ? (
            <div className="border-t-2 border-brand">
              <Row label="Total payable" value={formatNumber(t.totalPayable)} strong red />
            </div>
          ) : null}
        </section>

        <fieldset disabled={isFinal} className="contents">
        <section className="flex flex-col gap-3" aria-label="Discount and GST">
          <div>
            <p className="mb-1.5 text-xs text-muted">Discount (optional)</p>
            <div role="radiogroup" aria-label="Discount type" className="grid grid-cols-3 gap-1 rounded-lg bg-chip p-1 text-sm">
              {(
                [
                  ['none', 'None'],
                  ['amount', 'Amount ₹'],
                  ['percent', 'Percent %'],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  role="radio"
                  aria-checked={type === id}
                  onClick={() => setType(id)}
                  className={`min-h-10 rounded-md px-1 ${type === id ? 'bg-ink font-medium text-gold' : 'text-muted'}`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
          {type !== 'none' ? (
            <>
              <NumBox
                label={type === 'amount' ? 'Discount amount (₹)' : 'Discount (%)'}
                value={e.discount?.value}
                onCommit={(n) => set({ discount: { type: type as 'amount' | 'percent', value: n ?? 0 } })}
              />
              {overDiscount ? (
                <p role="alert" className="text-xs text-danger">
                  The discount is more than the A + B total.
                </p>
              ) : null}
            </>
          ) : null}

          <div>
            <p className="mb-1.5 text-xs text-muted">GST (optional, on the amount after discount)</p>
            <div className="mb-2 flex gap-2">
              {[0, 5, 12, 18].map((p) => (
                <button
                  key={p}
                  aria-pressed={(e.gstPercent ?? 0) === p}
                  onClick={() => set({ gstPercent: p || undefined })}
                  className={`min-h-10 flex-1 rounded-lg border text-sm ${(e.gstPercent ?? 0) === p ? 'border-ink bg-ink text-gold' : 'border-line bg-chip'}`}
                >
                  {p === 0 ? 'No GST' : `${p}%`}
                </button>
              ))}
            </div>
            <NumBox label="Other GST rate (%)" value={e.gstPercent && ![5, 12, 18].includes(e.gstPercent) ? e.gstPercent : undefined} onCommit={(n) => set({ gstPercent: n || undefined })} />
          </div>
        </section>

        </fieldset>

        <fieldset disabled={isFinal} className="contents">
        <SwitchRow label="Include terms and conditions" hint="Adds the terms page to the PDF" checked={e.includeTerms} onChange={(v) => set({ includeTerms: v })} />
        {e.includeTerms ? (
          <section aria-label="Scope of work" className="rounded-lg border border-gold bg-surface p-3">
            <p className="text-sm font-medium">Scope of work &amp; material specifications for this project</p>
            <p className="mt-0.5 text-[11px] text-muted">Last check before the PDF: change the materials, brands and payment terms for this project. This estimate only; your standard text in Settings is not changed.</p>
            <p className="mb-2 mt-1">
              <span className={scopeEdited ? 'badge-draft' : 'badge-start'}>{scopeEdited ? 'Edited' : 'Standard text'}</span>
            </p>
            <Link to={`/estimate/${e.id}/scope`} className="btn-outline !min-h-10 text-sm">
              Edit scope of work
            </Link>
          </section>
        ) : null}
        </fieldset>

        <section className="flex flex-col gap-2" aria-label="Output">
          <p className="text-xs text-muted">PDF file name: {fileName}</p>
          <div className="grid grid-cols-2 gap-2">
            <button className="btn-outline" onClick={() => navigate(`/estimate/${e.id}/preview`)}>
              Preview PDF
            </button>
            <button className="btn-primary" disabled={busy} onClick={savePdf}>
              {busy ? 'Creating PDF…' : 'Save / share PDF'}
            </button>
          </div>
          {note ? (
            <p role="status" className="text-xs text-muted">
              {note}
            </p>
          ) : null}
          <button className="btn-outline" onClick={() => downloadEstimateFile(e, baseName)}>
            Export .janvi file
          </button>
          {isFinal ? null : (
            <button className="btn-outline" onClick={() => setConfirmFinal(true)}>
              Mark as final
            </button>
          )}
          <Link to={`/estimate/${e.id}/rooms`} className="py-2 text-center text-sm text-muted">
            Back to rooms
          </Link>
        </section>
      </main>

      {confirmEdit ? (
        <ConfirmDialog
          title="Edit this Final estimate?"
          confirmLabel="Edit estimate"
          onCancel={() => setConfirmEdit(false)}
          onConfirm={() => {
            setConfirmEdit(false)
            set({ status: 'draft' })
          }}
        >
          <p>This estimate is marked Final. Editing it will change it back to a Draft.</p>
        </ConfirmDialog>
      ) : null}

      {confirmFinal ? (
        <ConfirmDialog title="Mark as final?" confirmLabel="Mark as final" onCancel={() => setConfirmFinal(false)} onConfirm={markFinal}>
          <p>
            The estimate will be labelled Final ({formatINR(t.totalPayable)}). You can still edit it later after a confirmation.
          </p>
        </ConfirmDialog>
      ) : null}
    </div>
  )
}

export default function Summary() {
  const { id } = useParams()
  return <EstimateShell id={id!} allowFinal>{(e) => <SummaryInner e={e} />}</EstimateShell>
}
