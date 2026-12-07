import { useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { saveEstimate, updateEstimate } from '../db'
import { buildBaseName, todayISO } from '../lib/format'
import { createEstimate } from '../lib/newEstimate'
import { getStandardScope } from '../lib/settings'
import { getDefaultAddOns } from '../lib/profile'
import { commercialScopeText } from '../lib/scope'
import { headerLines } from '../lib/pdfHeader'
import type { Estimate } from '../types'
import { EstimateShell } from '../components/EstimateShell'
import { Footer } from '../components/Controls'
import { Header } from '../components/Header'
import { SavedBadge } from '../components/SavedBadge'
import { useStep } from '../hooks/useStep'

type PType = Estimate['propertyType']

const TYPES: [PType, string][] = [
  ['apartment', 'Apartment'],
  ['villa', 'Villa'],
  ['commercial', 'Commercial'],
]

interface Values {
  propertyType?: PType
  customerName: string
  projectName: string
  houseNo: string
  blockOrAddress: string
  date: string
}

function DetailsForm({ initial, type, onType, saved, onValid, onNext }: {
  initial: Values
  /** Current property type (set here for a new estimate; changed on the next screen for an existing one) */
  type: PType
  onType?: (t: PType) => void
  /** Edit mode: show Saved and autosave while typing. */
  saved: boolean
  onValid?: (v: Values) => void
  onNext: (v: Values) => void
}) {
  const [v, setV] = useState<Values>(initial)
  const [tried, setTried] = useState(false)
  const set = (k: keyof Values) => (e: React.ChangeEvent<HTMLInputElement>) => setV((cur) => ({ ...cur, [k]: e.target.value }))
  const villa = type === 'villa'
  const commercial = type === 'commercial'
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

  const lines = headerLines({ ...v, blockOrAddress: v.blockOrAddress.trim() || undefined, propertyType: type })
  const fileName = buildBaseName(v)
  const err = (s: string) => (tried && !s.trim() ? 'border-danger' : '')
  const star = <b className="text-danger">*</b>

  return (
    <>
      <main className="flex flex-1 flex-col gap-3 px-4 pt-4">
        {onType ? (
          <div role="radiogroup" aria-label="Property type" className="grid grid-cols-3 gap-1 rounded-lg bg-chip p-1 text-[15px]">
            {TYPES.map(([t, label]) => (
              <button
                key={t}
                role="radio"
                aria-checked={type === t}
                onClick={() => onType(t)}
                className={`min-h-11 rounded-md ${type === t ? 'bg-ink font-medium text-gold' : 'text-muted'}`}
              >
                {label}
              </button>
            ))}
          </div>
        ) : null}
        <label>
          <span className="mb-1 block text-xs text-muted">{commercial ? 'Customer or company name' : 'Customer name'} {star}</span>
          <input className={`field ${err(v.customerName)}`} value={v.customerName} onChange={set('customerName')} autoComplete="off" />
        </label>
        <label>
          <span className="mb-1 block text-xs text-muted">Project name {star}</span>
          <input className={`field ${err(v.projectName)}`} value={v.projectName} onChange={set('projectName')} autoComplete="off" list={commercial ? 'project-suggestions' : undefined} />
          {commercial ? (
            <datalist id="project-suggestions">
              {['Office interior work', 'Showroom interior work', 'Clinic interior work', 'Restaurant interior work', 'Retail shop interior work'].map((x) => (
                <option key={x} value={x} />
              ))}
            </datalist>
          ) : null}
        </label>
        <div className="flex gap-3">
          <label className="min-w-0 flex-1">
            <span className="mb-1 block text-xs text-muted">{commercial ? 'Shop or office no' : 'House or flat no'} {star}</span>
            <input className={`field ${err(v.houseNo)}`} value={v.houseNo} onChange={set('houseNo')} autoComplete="off" placeholder={commercial ? 'e.g. Office 204' : undefined} />
          </label>
          <label className="min-w-0 flex-1">
            <span className="mb-1 block text-xs text-muted">{villa || commercial ? (commercial ? 'Building or address' : 'Address') : 'Block or tower'}</span>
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
        {tried && missing ? <p className="text-xs text-danger">{commercial ? 'Customer name, project name and shop or office no are required.' : 'Customer name, project name and house number are required.'}</p> : null}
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
  const [type, setType] = useState<PType>('apartment')
  return (
    <div className="app-frame">
      <Header title="New estimate" back="/" right="Step 1 of 5" />
      <DetailsForm
        initial={{ customerName: '', projectName: '', houseNo: '', blockOrAddress: '', date: todayISO() }}
        type={type}
        onType={setType}
        saved={false}
        onNext={async (v) => {
          const e = createEstimate({ ...v, propertyType: type }, type === 'commercial' ? commercialScopeText(await getStandardScope()) : await getStandardScope(), await getDefaultAddOns())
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
        type={e.propertyType}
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
