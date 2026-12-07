import { useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, deleteEstimate, listEstimates, saveEstimate } from '../db'
import { estimateTotals } from '../lib/calc'
import { asCopy, parseEstimateFile } from '../lib/estimateFile'
import { formatDate, formatEdited, formatINR } from '../lib/format'
import type { Estimate } from '../types'
import { buildSampleEstimate, buildSampleFinal } from '../data/sampleEstimate'
import { Header } from '../components/Header'
import { SwipeRow } from '../components/SwipeRow'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { EditDetailsSheet } from '../components/EditDetailsSheet'
import { pipelineSummary, stageLabel, stageOf, STAGE_TAG, type Stage } from '../finance/stage'
import { STAGES } from '../finance/types'

type Tab = 'device' | 'files'

export default function OpenExisting() {
  const navigate = useNavigate()
  // The test-data button is only for developers: use the address ending #/open?sample=1
  const [params] = useSearchParams()
  const showSample = import.meta.env.DEV || params.has('sample')
  const [tab, setTab] = useState<Tab>('device')
  const [query, setQuery] = useState('')
  const [stageFilter, setStageFilter] = useState<'all' | Stage>('all')
  const [toDelete, setToDelete] = useState<Estimate | null>(null)
  const [toEdit, setToEdit] = useState<Estimate | null>(null)
  const [clash, setClash] = useState<Estimate | null>(null)
  const [message, setMessage] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null)
  const fileInput = useRef<HTMLInputElement>(null)

  const estimates = useLiveQuery(() => listEstimates(), [])
  const q = query.trim().toLowerCase()
  const shown = (estimates ?? []).filter(
    (e) => (!q || [e.customerName, e.projectName, e.houseNo].some((s) => s.toLowerCase().includes(q))) && (stageFilter === 'all' || stageOf(e) === stageFilter),
  )
  const pipe = pipelineSummary((estimates ?? []).map((e) => ({ stage: stageOf(e), value: estimateTotals(e).totalPayable })))

  const onFile = async (file: File | undefined) => {
    if (!file) return
    setMessage(null)
    const result = parseEstimateFile(await file.text())
    if (!result.ok) {
      setMessage({ kind: 'error', text: result.error })
      return
    }
    // Never overwrite silently: if the same estimate is already here, ask.
    const existing = await db.estimates.get(result.estimate.id)
    if (existing) {
      setClash(result.estimate)
      return
    }
    await saveEstimate(result.estimate, { keepTimestamp: true })
    finishImport(result.estimate, 'Imported')
  }

  const finishImport = (e: Estimate, verb: string) => {
    setClash(null)
    setMessage({ kind: 'ok', text: `${verb}: ${e.customerName} · ${e.houseNo}` })
    setTab('device')
  }

  const loadSamples = async () => {
    await saveEstimate(buildSampleEstimate(), { keepTimestamp: true })
    await saveEstimate(buildSampleFinal(), { keepTimestamp: true })
  }

  return (
    <div className="app-frame">
      <Header title="Open estimate" back="/" />
      <main className="flex flex-1 flex-col gap-3 px-4 pb-8 pt-4">
        <div role="tablist" className="grid grid-cols-2 gap-1 rounded-lg bg-chip p-1 text-sm">
          {(
            [
              ['device', `On this device${estimates ? ` (${estimates.length})` : ''}`],
              ['files', 'Files and iCloud'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              role="tab"
              aria-selected={tab === id}
              onClick={() => setTab(id)}
              className={`min-h-10 rounded-md px-2 ${tab === id ? 'bg-ink font-medium text-gold' : 'text-muted'}`}
            >
              {label}
            </button>
          ))}
        </div>

        {message ? (
          <p
            role="status"
            className={`rounded-lg px-3 py-2 text-sm ${message.kind === 'ok' ? 'bg-emerald-100 text-emerald-900' : 'bg-red-100 text-red-900'}`}
          >
            {message.text}
          </p>
        ) : null}

        {tab === 'device' ? (
          <>
            <input
              type="search"
              className="field"
              placeholder="Search name, project or house no"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label="Search estimates"
            />

            {estimates && estimates.length > 0 ? (
              <>
                <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter by status">
                  <button aria-pressed={stageFilter === 'all'} onClick={() => setStageFilter('all')} className={`min-h-9 rounded-full border px-3 text-[13px] ${stageFilter === 'all' ? 'border-ink bg-ink font-medium text-gold' : 'border-line bg-surface'}`}>
                    All {estimates.length}
                  </button>
                  {STAGES.map((s) => (
                    <button key={s.id} aria-pressed={stageFilter === s.id} onClick={() => setStageFilter(s.id)} className={`min-h-9 rounded-full border px-3 text-[13px] ${stageFilter === s.id ? 'border-ink bg-ink font-medium text-gold' : 'border-line bg-surface'}`}>
                      {s.label} {pipe.counts[s.id]}
                    </button>
                  ))}
                </div>
                <div className="flex justify-between rounded-lg border border-line bg-surface px-3 py-2 text-xs" aria-label="Pipeline summary">
                  <span>Open value<br /><b className="num text-sm">{formatINR(pipe.openValue)}</b></span>
                  <span className="text-right">Win rate<br /><b className="num text-sm">{pipe.winRate === null ? '–' : `${pipe.winRate}%`}</b></span>
                </div>
              </>
            ) : null}

            {estimates === undefined ? null : shown.length === 0 ? (
              <div className="mt-6 flex flex-col items-center gap-3 rounded-lg border border-dashed border-line p-6 text-center">
                <p className="text-sm text-muted">
                  {estimates.length === 0 ? 'No saved estimates on this device yet.' : 'No estimates match your search.'}
                </p>
                {estimates.length === 0 ? (
                  <>
                    <button className="btn-primary" onClick={() => navigate('/new')}>
                      + Start new estimate
                    </button>
                    {showSample ? (
                      <button className="btn-outline text-sm" onClick={loadSamples}>
                        Load sample estimates (for testing)
                      </button>
                    ) : null}
                  </>
                ) : null}
              </div>
            ) : (
              <>
                <p className="text-xs text-muted">Newest first · swipe a row left (or tap ⋯) for Edit details and Delete</p>
                <ul className="flex flex-col gap-2">
                  {shown.map((e) => (
                    <li key={e.id}>
                      <SwipeRow
                        label={`${e.customerName}, ${e.houseNo}`}
                        onOpen={() => navigate(`/estimate/${e.id}`)}
                        actions={[
                          { label: 'Edit details', className: 'bg-gold text-on-gold', onClick: () => setToEdit(e) },
                          { label: 'Delete', className: 'bg-danger text-white', onClick: () => setToDelete(e) },
                        ]}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p className="truncate text-[15px] font-medium">
                              {e.customerName} · {e.houseNo}
                            </p>
                            <p className="truncate text-xs text-muted">
                              {e.projectName} · {formatEdited(e.updatedAt)}
                            </p>
                          </div>
                          <div className="flex shrink-0 flex-col items-end gap-1">
                            <span className="num text-sm font-medium">{formatINR(estimateTotals(e).totalPayable)}</span>
                            {e.stage ? (
                              <span className={`inline-block whitespace-nowrap rounded px-2 py-0.5 text-[11px] font-medium ${STAGE_TAG[e.stage]}`}>{stageLabel(e.stage)}</span>
                            ) : (
                              <span className={e.status === 'final' ? 'badge-final' : 'badge-draft'}>
                                {e.status === 'final' ? 'Final' : 'Draft'}
                              </span>
                            )}
                          </div>
                        </div>
                      </SwipeRow>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </>
        ) : (
          <div className="flex flex-col gap-3">
            <p className="text-sm text-muted">
              Open an estimate file (.janvi) saved in the Files app, iCloud Drive, Google Drive, or sent to you on WhatsApp.
            </p>
            <input
              ref={fileInput}
              type="file"
              className="hidden"
              onChange={(e) => {
                onFile(e.target.files?.[0])
                e.target.value = ''
              }}
            />
            <button className="btn-primary" onClick={() => fileInput.current?.click()}>
              Browse Files app
            </button>
            <p className="text-xs text-muted">
              If the same estimate is already on this device you will be asked whether to replace it or keep both. Nothing is
              overwritten without asking.
            </p>
          </div>
        )}
      </main>

      {toDelete ? (
        <ConfirmDialog
          title="Delete this estimate?"
          confirmLabel="Delete"
          danger
          onCancel={() => setToDelete(null)}
          onConfirm={async () => {
            await deleteEstimate(toDelete.id)
            setToDelete(null)
          }}
        >
          <p>
            <b className="text-fg">
              {toDelete.customerName} · {toDelete.houseNo}
            </b>{' '}
            ({toDelete.projectName}, {formatDate(toDelete.date)}) will be removed from this device. This cannot be undone.
          </p>
        </ConfirmDialog>
      ) : null}

      {toEdit ? (
        <EditDetailsSheet
          estimate={toEdit}
          onClose={() => setToEdit(null)}
          onSave={async (next) => {
            await saveEstimate(next)
            setToEdit(null)
          }}
        />
      ) : null}

      {clash ? (
        <ConfirmDialog
          title="Already on this device"
          confirmLabel="Replace existing"
          danger
          altLabel="Keep both"
          onAlt={async () => {
            const copy = asCopy(clash)
            await saveEstimate(copy, { keepTimestamp: true })
            finishImport(copy, 'Imported as a copy')
          }}
          onCancel={() => setClash(null)}
          onConfirm={async () => {
            await saveEstimate(clash, { keepTimestamp: true })
            finishImport(clash, 'Replaced')
          }}
        >
          <p>
            An estimate for{' '}
            <b className="text-fg">
              {clash.customerName} · {clash.houseNo}
            </b>{' '}
            is already saved here. Replace it with the file, or keep both (the file is saved as a copy)?
          </p>
        </ConfirmDialog>
      ) : null}
    </div>
  )
}
