import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { Sheet } from '../components/Sheet'
import { updateEstimate } from '../db'
import { estimateTotals } from '../lib/calc'
import { formatINR, todayISO } from '../lib/format'
import type { Estimate } from '../types'
import { createProjectFromEstimate, fdb } from './db'
import { stageOf, type Stage } from './stage'
import { STAGES } from './types'

const LOST_REASONS = ['Price too high', 'Chose someone else', 'Postponed', 'Other']

/** "Customer status" on the estimate Summary: Draft, Sent, Negotiating, Finalised, Lost. */
export function StageControl({ e }: { e: Estimate }) {
  const navigate = useNavigate()
  const stage = stageOf(e)
  const [finalise, setFinalise] = useState(false)
  const [lost, setLost] = useState(false)
  const [away, setAway] = useState<Stage | null>(null)
  const project = useLiveQuery(async () => (await fdb.projects.where('estimateId').equals(e.id).first()) ?? null, [e.id])

  const set = (s: Stage, reason?: string) => updateEstimate(e.id, (cur) => ({ ...cur, stage: s, lostReason: s === 'lost' ? reason : undefined }))

  const pick = (s: Stage) => {
    if (s === stage) return
    if (s === 'finalised') return setFinalise(true)
    if (s === 'lost') return setLost(true)
    if (stage === 'finalised' && project) return setAway(s)
    set(s)
  }

  return (
    <section aria-label="Customer status" className="rounded-lg border border-line bg-surface p-3">
      <p className="mb-2 text-xs text-muted">Customer status</p>
      <div className="flex flex-wrap gap-1.5">
        {STAGES.map((s) => (
          <button
            key={s.id}
            aria-pressed={stage === s.id}
            onClick={() => pick(s.id)}
            className={`min-h-9 rounded-full border px-3 text-[13px] ${stage === s.id ? 'border-ink bg-ink font-medium text-gold' : 'border-line bg-surface text-fg'}`}
          >
            {s.label}
          </button>
        ))}
      </div>
      {e.stage === 'lost' && e.lostReason ? <p className="mt-2 text-xs text-muted">Lost: {e.lostReason}</p> : null}
      {stage === 'finalised' && project ? (
        <Link to={`/project/${project.id}`} className="btn-outline mt-3 !min-h-10 text-[13px]">
          Open project &amp; track money ›
        </Link>
      ) : stage !== 'finalised' ? (
        <button className="btn-primary mt-3 !min-h-11 text-sm" onClick={() => setFinalise(true)}>
          Customer confirmed: finalise
        </button>
      ) : null}

      {finalise ? (
        <FinaliseSheet
          e={e}
          onClose={() => setFinalise(false)}
          onCreate={async (opts) => {
            await createProjectFromEstimate(e, opts)
            await set('finalised')
            const p = await fdb.projects.where('estimateId').equals(e.id).first()
            setFinalise(false)
            if (p) navigate(`/project/${p.id}`)
          }}
        />
      ) : null}
      {lost ? (
        <LostSheet
          onClose={() => setLost(false)}
          onSave={async (r) => {
            await set('lost', r)
            setLost(false)
          }}
        />
      ) : null}
      {away ? (
        <ConfirmDialog title="Change the status?" confirmLabel="Change status" onCancel={() => setAway(null)} onConfirm={async () => { await set(away); setAway(null) }}>
          <p>The project and its money records stay in Projects. Only the estimate status changes.</p>
        </ConfirmDialog>
      ) : null}
    </section>
  )
}

function FinaliseSheet({ e, onClose, onCreate }: { e: Estimate; onClose: () => void; onCreate: (o: { startDate: string; gstIncluded: boolean }) => Promise<void> }) {
  const t = estimateTotals(e)
  const [start, setStart] = useState(todayISO())
  const [gst, setGst] = useState(false)
  const [busy, setBusy] = useState(false)
  const value = gst ? t.totalPayable : t.afterDiscount
  return (
    <Sheet title="Finalise project" onClose={onClose}>
      <p className="mb-3 text-xs text-muted">This keeps the quote as it is now and creates a project to track money received and spent.</p>
      <div className="mb-3 flex items-center justify-between rounded-lg bg-chip px-3 py-2 text-sm">
        <span>Contract value</span>
        <b className="num">{formatINR(value)}</b>
      </div>
      <label className="mb-3 block">
        <span className="mb-1 block text-xs text-muted">Start date</span>
        <input type="date" className="field" value={start} onChange={(ev) => setStart(ev.target.value)} aria-label="Start date" />
      </label>
      {t.gstAmount > 0 ? (
        <label className="mb-3 flex items-center justify-between gap-3 text-sm">
          <span>
            Include GST in project income
            <span className="block text-[11px] text-muted">Off: money and profit ignore GST ({formatINR(t.gstAmount)})</span>
          </span>
          <input type="checkbox" className="h-6 w-6" checked={gst} onChange={(ev) => setGst(ev.target.checked)} aria-label="Include GST" />
        </label>
      ) : null}
      <div className="flex flex-col gap-2 pb-2">
        <button
          className="btn-primary"
          disabled={busy}
          onClick={async () => {
            setBusy(true)
            await onCreate({ startDate: start, gstIncluded: gst })
          }}
        >
          Create project
        </button>
        <button className="btn-outline" onClick={onClose}>
          Cancel
        </button>
      </div>
    </Sheet>
  )
}

function LostSheet({ onClose, onSave }: { onClose: () => void; onSave: (reason: string) => void }) {
  const [reason, setReason] = useState(LOST_REASONS[0])
  return (
    <Sheet title="Why was it lost?" onClose={onClose}>
      <div className="mb-3 flex flex-wrap gap-1.5">
        {LOST_REASONS.map((r) => (
          <button key={r} aria-pressed={reason === r} onClick={() => setReason(r)} className={`min-h-9 rounded-full border px-3 text-[13px] ${reason === r ? 'border-ink bg-ink text-gold' : 'border-line'}`}>
            {r}
          </button>
        ))}
      </div>
      <div className="flex flex-col gap-2 pb-2">
        <button className="btn-primary" onClick={() => onSave(reason)}>
          Mark as lost
        </button>
        <button className="btn-outline" onClick={onClose}>
          Cancel
        </button>
      </div>
    </Sheet>
  )
}
