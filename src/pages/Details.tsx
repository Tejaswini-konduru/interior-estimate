import { useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { saveEstimate, updateEstimate } from '../db'
import { buildBaseName, todayISO } from '../lib/format'
import { createEstimate } from '../lib/newEstimate'
import { getStandardScope } from '../lib/settings'
import { headerLines } from '../lib/pdfHeader'
import type { Estimate } from '../types'
import { EstimateShell } from '../components/EstimateShell'
import { Footer } from '../components/Controls'
import { Header } from '../components/Header'
import { SavedBadge } from '../components/SavedBadge'
import { useStep } from '../hooks/useStep'

interface Values {
  customerName: string
  projectName: string
  houseNo: string
  blockOrAddress: string
  date: string
}

function DetailsForm({ initial, villa, saved, onValid, onNext }: {
  initial: Values
  villa: boolean
  /** Edit mode: show Saved and autosave while typing. */
  saved: boolean
  onValid?: (v: Values) => void
  onNext: (v: Values) => void
}) {
  const [v, setV] = useState<Values>(initial)
  const [tried, setTried] = useState(false)
  const set = (k: keyof Values) => (e: React.ChangeEvent<HTMLInputElement>) => setV((cur) => ({ ...cur, [k]: e.target.value }))
  const missing = !v.customerName.trim() || !v.projectName.trim() || !v.houseNo.trim()
  const first = useRef(true)

  // Autosave about 300 ms after the last keystroke (edit mode, only when the required fields are filled in).
  useEffect(() => {
    if (first.current) {
      first.current = false
      return
    }
    if (!onValid || missing) return
    const t = setTimeout(() => onValid(v), 300)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [v])

  const lines = headerLines({ ...v, blockOrAddress: v.blockOrAddress.trim() || undefined, propertyType: villa ? 'villa' : 'apartment' })
  const fileName = buildBaseName(v)
  const err = (s: string) => (tried && !s.trim() ? 'border-brand' : '')
  const star = <b className="text-brand">*</b>

  return (
    <>
      <main className="flex flex-1 flex-col gap-3 px-4 pt-4">
        <label>
          <span className="mb-1 block text-xs text-muted">Customer name {star}</span>
          <input className={`field ${err(v.customerName)}`} value={v.customerName} onChange={set('customerName')} autoComplete="off" />
        </label>
        <label>
          <span className="mb-1 block text-xs text-muted">Project name {star}</span>
          <input className={`field ${err(v.projectName)}`} value={v.projectName} onChange={set('projectName')} autoComplete="off" />
        </label>
        <div className="flex gap-3">
          <label className="min-w-0 flex-1">
            <span className="mb-1 block text-xs text-muted">House or flat no {star}</span>
            <input className={`field ${err(v.houseNo)}`} value={v.houseNo} onChange={set('houseNo')} autoComplete="off" />
          </label>
          <label className="min-w-0 flex-1">
            <span className="mb-1 block text-xs text-muted">{villa ? 'Address' : 'Block or tower'}</span>
            <input className="field" value={v.blockOrAddress} onChange={set('blockOrAddress')} autoComplete="off" />
          </label>
        </div>
        <label>
          <span className="mb-1 block text-xs text-muted">Date</span>
          <input type="date" className="field" value={v.date} onChange={set('date')} />
        </label>

        <section aria-label="PDF header preview">
          <h2 className="mb-1.5 text-xs text-muted">PDF header preview</h2>
          <div className="rounded border border-line bg-white p-3 text-[12px] leading-relaxed text-neutral-900">
            <p className="mb-1 text-sm font-bold">Project estimation</p>
            <div className="flex justify-between gap-2">
              <div className="min-w-0">
                <p>
                  <b>{lines.customer.split(': ')[0]}:</b> {lines.customer.split(': ').slice(1).join(': ')}
                </p>
                <p>
                  <b>LOCATION:</b> {lines.location.replace('LOCATION: ', '')}
                </p>
                <p>{lines.project}</p>
              </div>
              <p className="shrink-0">{lines.date}</p>
            </div>
          </div>
          <p className="mt-2 break-all text-[11px] text-muted">
            PDF file name: {fileName ? `${fileName}.pdf` : 'CustomerName_ProjectName_HouseNo.pdf'}
          </p>
        </section>
        {tried && missing ? <p className="text-xs text-brand">Customer name, project name and house number are required.</p> : null}
        <p className="text-[11px] text-muted">{star} Required. The PDF file name is built from these fields.{saved ? ' Changes save automatically.' : ''}</p>
      </main>
      <div className="px-4">
        <Footer>
          <button
            className="btn-primary"
            onClick={() => {
              setTried(true)
              if (!missing) onNext(v)
            }}
          >
            Next: property type
          </button>
        </Footer>
      </div>
    </>
  )
}

/** Step 1 for a brand-new estimate. The estimate is created when the admin taps Next. */
export function NewEstimate() {
  const navigate = useNavigate()
  return (
    <div className="app-frame">
      <Header title="New estimate" back="/" right="Step 1 of 5" />
      <DetailsForm
        initial={{ customerName: '', projectName: '', houseNo: '', blockOrAddress: '', date: todayISO() }}
        villa={false}
        saved={false}
        onNext={async (v) => {
          const e = createEstimate(v, await getStandardScope())
          await saveEstimate(e, { keepTimestamp: true })
          navigate(`/estimate/${e.id}/setup`, { replace: true })
        }}
      />
    </div>
  )
}

function EditInner({ e }: { e: Estimate }) {
  const navigate = useNavigate()
  useStep(e, 1)
  return (
    <div className="app-frame">
      <Header title="Customer details" back="/open" right={<SavedBadge step={1} />} />
      <DetailsForm
        initial={{ customerName: e.customerName, projectName: e.projectName, houseNo: e.houseNo, blockOrAddress: e.blockOrAddress ?? '', date: e.date }}
        villa={e.propertyType === 'villa'}
        saved
        onValid={(v) =>
          updateEstimate(e.id, (cur) => ({
            ...cur,
            customerName: v.customerName.trim(),
            projectName: v.projectName.trim(),
            houseNo: v.houseNo.trim(),
            blockOrAddress: v.blockOrAddress.trim() || undefined,
            date: v.date,
          }))
        }
        onNext={async (v) => {
          await updateEstimate(e.id, (cur) => ({
            ...cur,
            customerName: v.customerName.trim(),
            projectName: v.projectName.trim(),
            houseNo: v.houseNo.trim(),
            blockOrAddress: v.blockOrAddress.trim() || undefined,
            date: v.date,
            currentStep: 2,
          }))
          navigate(`/estimate/${e.id}/setup`)
        }}
      />
    </div>
  )
}

export function EditDetails() {
  const { id } = useParams()
  return <EstimateShell id={id!}>{(e) => <EditInner key={e.id} e={e} />}</EstimateShell>
}
