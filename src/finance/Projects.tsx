import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { Header } from '../components/Header'
import { formatINR } from '../lib/format'
import { projectMoney, signedINR, toneOf } from './calc'
import { fdb } from './db'

export default function Projects() {
  const [show, setShow] = useState<'running' | 'completed'>('running')
  const data = useLiveQuery(async () => ({ projects: await fdb.projects.orderBy('updatedAt').reverse().toArray(), payments: await fdb.payments.toArray(), expenses: await fdb.expenses.toArray() }), [])
  if (!data) return null
  const { projects, payments, expenses } = data
  const shown = projects.filter((p) => p.status === show)
  const unpaid = expenses.filter((x) => x.unpaid)
  return (
    <div className="app-frame">
      <Header title="Projects & Finance" back="/" />
      <main className="flex flex-1 flex-col gap-3 px-4 pb-8 pt-4">
        <div role="tablist" className="grid grid-cols-2 gap-1 rounded-lg bg-chip p-1 text-sm">
          {(['running', 'completed'] as const).map((s) => (
            <button key={s} role="tab" aria-selected={show === s} onClick={() => setShow(s)} className={`min-h-10 rounded-md px-2 ${show === s ? 'bg-ink font-medium text-gold' : 'text-muted'}`}>
              {s === 'running' ? 'Running' : 'Completed'} {projects.filter((p) => p.status === s).length}
            </button>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-2">
          <Link to="/projects/payables" className="btn-outline !min-h-11 text-[13px]">
            Bills to pay{unpaid.length ? ` (${unpaid.length})` : ''}
          </Link>
          <Link to="/projects/reports" className="btn-outline !min-h-11 text-[13px]">
            Reports &amp; backup
          </Link>
        </div>
        {shown.length === 0 ? (
          <div className="mt-4 rounded-lg border border-dashed border-line p-6 text-center text-sm text-muted">
            {projects.length === 0 ? (
              <>
                <p>No projects yet.</p>
                <p className="mt-1">When a customer confirms, open the estimate and tap <b className="text-fg">Customer confirmed: finalise</b>.</p>
                <Link to="/open" className="btn-primary mt-3">Open estimates</Link>
              </>
            ) : (
              <p>No {show} projects.</p>
            )}
          </div>
        ) : (
          <ul className="flex flex-col gap-2">
            {shown.map((p) => {
              const m = projectMoney(p, payments.filter((x) => x.projectId === p.id), expenses.filter((x) => x.projectId === p.id))
              const pct = p.contractValue > 0 ? Math.min(100, Math.round((m.received / p.contractValue) * 100)) : 0
              return (
                <li key={p.id}>
                  <Link to={`/project/${p.id}`} className="block rounded-lg border border-line bg-surface p-3" aria-label={`${p.customerName} ${p.houseNo}`}>
                    <p className="truncate text-[15px] font-medium">{p.customerName} · {p.houseNo}</p>
                    <p className="truncate text-xs text-muted">{p.projectName} · Contract {formatINR(p.contractValue)}</p>
                    <div className="my-2 h-2 overflow-hidden rounded-full bg-chip" aria-hidden="true"><div className="h-full bg-gold" style={{ width: `${pct}%` }} /></div>
                    <div className="flex justify-between text-xs text-muted"><span>Received {pct}%</span><span>Spent {formatINR(m.spent)}</span></div>
                    <div className="mt-1 flex justify-between text-sm"><span>Profit so far</span><b className={`num ${toneOf(m.profitSoFar)}`}>{signedINR(m.profitSoFar, formatINR)}</b></div>
                  </Link>
                </li>
              )
            })}
          </ul>
        )}
      </main>
    </div>
  )
}
