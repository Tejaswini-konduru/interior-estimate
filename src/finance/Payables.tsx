import { Link } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { Header } from '../components/Header'
import { formatDate, formatINR, todayISO } from '../lib/format'
import { fdb } from './db'

/** Bills bought on credit and not paid yet, across all projects */
export default function Payables() {
  const data = useLiveQuery(async () => ({ list: (await fdb.expenses.filter((x) => !!x.unpaid).toArray()).sort((a, b) => (a.payBy ?? '9999').localeCompare(b.payBy ?? '9999')), projects: await fdb.projects.toArray() }), [])
  if (!data) return null
  const name = new Map(data.projects.map((p) => [p.id, `${p.customerName} · ${p.houseNo}`]))
  const total = data.list.reduce((s, x) => s + x.amount, 0)
  const today = todayISO()
  return (
    <div className="app-frame">
      <Header title="Bills to pay" back="/projects" />
      <main className="flex flex-1 flex-col gap-3 px-4 pb-8 pt-4">
        <div className="flex justify-between rounded-lg border border-gold bg-surface px-3 py-2 text-sm"><span>Total to pay</span><b className="num">{formatINR(total)}</b></div>
        {data.list.length === 0 ? <p className="rounded-lg border border-dashed border-line p-6 text-center text-sm text-muted">No unpaid bills.</p> : null}
        <ul className="flex flex-col gap-2">
          {data.list.map((x) => (
            <li key={x.id} className="rounded-lg border border-line bg-surface p-3">
              <div className="flex justify-between gap-2"><span className="truncate font-medium">{x.paidTo || x.category}</span><b className="num">{formatINR(x.amount)}</b></div>
              <p className="text-xs text-muted"><Link to={`/project/${x.projectId}?tab=expenses`} className="underline">{name.get(x.projectId) ?? 'Project'}</Link> · {x.category}</p>
              <p className={`text-xs ${x.payBy && x.payBy < today ? 'text-danger' : 'text-muted'}`}>{x.payBy ? `${x.payBy < today ? 'Overdue · ' : 'Pay by '}${formatDate(x.payBy)}` : 'No pay-by date'}</p>
              <button className="btn-outline mt-2 !min-h-10 text-[13px]" onClick={() => fdb.expenses.update(x.id, { unpaid: false, paidOn: today })}>Mark paid</button>
            </li>
          ))}
        </ul>
      </main>
    </div>
  )
}
