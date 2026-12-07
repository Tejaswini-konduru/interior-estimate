import { Link, useNavigate } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { latestDraft } from '../db'
import { roomsDone } from '../lib/calc'
import { formatEdited } from '../lib/format'
import { TOTAL_STEPS } from '../types'
import { Header } from '../components/Header'
import { useBrand } from '../lib/brand'
import { InstallTip } from '../components/InstallTip'

export default function Home() {
  const navigate = useNavigate()
  const brand = useBrand()
  // undefined while loading, null when there is no draft
  const draft = useLiveQuery(async () => (await latestDraft()) ?? null, [])

  const room = draft?.rooms.find((r) => r.id === draft.currentRoomId)
  const total = draft?.rooms.length ?? 0
  const done = draft ? roomsDone(draft.rooms) : 0

  return (
    <div className="app-frame">
      <Header title={brand?.name ?? ""} showLogo right="Admin" />
      <main className="flex flex-1 flex-col gap-3 px-4 pb-6 pt-6">
        <div className="flex flex-col items-center gap-2 pb-2">
          {brand ? <img src={brand.logoUrl} alt={`${brand.name} logo`} className={`h-32 bg-white object-contain shadow-lg ${brand.round ? 'w-32 rounded-full' : 'max-w-[220px] rounded-2xl p-2'}`} /> : null}
          {brand?.tagline ? <p className="text-sm text-muted">{brand.tagline}</p> : null}
        </div>

        <Link to="/new" className="btn-primary text-base">
          + Start new estimate
        </Link>
        <Link to="/open" className="btn-outline text-base">
          Open existing
        </Link>

        <section aria-label="Standard text and company details" className="rounded-lg border border-gold bg-surface p-3 text-sm">
          <p className="font-medium">Standard text &amp; company details</p>
          <p className="mb-2 mt-0.5 text-[11px] text-muted">
            What every new estimate starts with. Estimates you already made keep their own copy, so old quotes never change.
          </p>
          <div className="grid grid-cols-2 gap-2">
            <Link to="/settings/scope" className="btn-outline !min-h-10 text-[13px]">
              Scope of work
            </Link>
            <Link to="/settings/contact" className="btn-outline !min-h-10 text-[13px]">
              Contact details
            </Link>
          </div>
          <Link to="/settings/profile" className="btn-outline mt-2 !min-h-10 text-[13px]">
            Business profile, logo &amp; colours
          </Link>
        </section>

        {draft ? (
          <section className="mt-3">
            <h2 className="mb-2 text-xs text-muted">Continue where you left off</h2>
            <div className="rounded-lg border border-gold bg-surface p-3">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate text-[15px] font-medium">
                    {draft.customerName} · {draft.houseNo}
                  </p>
                  <p className="text-xs text-muted">
                    {draft.projectName}
                    {room ? ` · ${room.name}` : ''} · edited {formatEdited(draft.updatedAt)}
                  </p>
                </div>
                <span className="badge-draft">Draft</span>
              </div>
              {total > 0 ? (
                <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-chip" aria-hidden="true">
                  <div className="h-full rounded-full bg-gold" style={{ width: `${(done / total) * 100}%` }} />
                </div>
              ) : null}
              <p className="mt-2 text-xs text-muted">
                Step {draft.currentStep} of {TOTAL_STEPS}
                {total > 0 ? ` · ${done} of ${total} rooms done` : ''}
              </p>
              <button className="btn-primary mt-3 min-h-11" onClick={() => navigate(`/estimate/${draft.id}`)}>
                Resume
              </button>
            </div>
          </section>
        ) : null}

        <InstallTip />

        <p className="mt-auto pt-6 text-center text-xs text-muted">Estimates are saved on this device. Use Export on the summary screen to keep a backup copy.</p>
      </main>
    </div>
  )
}
