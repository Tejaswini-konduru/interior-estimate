import { useRef, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Header } from '../components/Header'
import { formatINR } from '../lib/format'
import { buildBackup, parseBackup, restoreBackup } from './backup'
import { financeCsv, periodReport, signedINR, type Period, toneOf } from './calc'
import { fdb } from './db'
import { shareReportPdf } from './reportPdf'

const PERIODS: { id: Period; label: string }[] = [
  { id: 'month', label: 'This month' },
  { id: '3months', label: 'Last 3 months' },
  { id: 'year', label: 'This year' },
  { id: 'all', label: 'All time' },
]

async function shareText(name: string, text: string, type: string) {
  const file = new File([text], name, { type })
  const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean }
  if (nav.canShare?.({ files: [file] })) {
    try {
      await nav.share({ files: [file] })
    } catch {
      // cancelled
    }
    return
  }
  const url = URL.createObjectURL(file)
  const a = document.createElement('a')
  a.href = url
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 4000)
}

export default function Reports() {
  const [period, setPeriod] = useState<Period>('3months')
  const [msg, setMsg] = useState('')
  const importRef = useRef<HTMLInputElement>(null)
  const data = useLiveQuery(async () => ({ projects: await fdb.projects.toArray(), payments: await fdb.payments.toArray(), expenses: await fdb.expenses.toArray() }), [])
  if (!data) return null
  const r = periodReport(data.projects, data.payments, data.expenses, period)
  const label = PERIODS.find((p) => p.id === period)!.label
  return (
    <div className="app-frame">
      <Header title="Reports & backup" back="/projects" right={msg} />
      <main className="flex flex-1 flex-col gap-3 px-4 pb-8 pt-4">
        <div className="flex flex-wrap gap-1.5">
          {PERIODS.map((p) => (
            <button key={p.id} aria-pressed={period === p.id} onClick={() => setPeriod(p.id)} className={`min-h-9 rounded-full border px-3 text-[13px] ${period === p.id ? 'border-ink bg-ink font-medium text-gold' : 'border-line bg-surface'}`}>{p.label}</button>
          ))}
        </div>
        <section className="rounded-lg border border-line bg-surface p-3 text-sm" aria-label="Totals">
          <div className="flex justify-between py-1"><span>Money received</span><b className="num text-emerald-700 dark:text-emerald-400">{formatINR(r.received)}</b></div>
          <div className="flex justify-between py-1"><span>Money spent</span><b className="num text-danger">{formatINR(r.spent)}</b></div>
          <div className="flex justify-between border-t border-line py-1 pt-2"><b>Profit</b><b className={`num ${toneOf(r.profit)}`}>{signedINR(r.profit, formatINR)}</b></div>
          <div className="flex justify-between py-1"><span>Margin</span><b className="num">{r.margin.toFixed(1)}%</b></div>
        </section>
        <ul className="flex flex-col gap-2">
          {r.rows.map((x) => (
            <li key={x.project.id} className="flex items-center justify-between rounded-lg border border-line bg-surface px-3 py-2.5 text-sm">
              <span className="min-w-0 truncate">{x.project.customerName} · {x.project.houseNo}</span>
              <b className={`num ${toneOf(x.profit)}`}>{signedINR(x.profit, formatINR)}</b>
            </li>
          ))}
          {r.rows.length === 0 ? <li className="rounded-lg border border-dashed border-line p-4 text-center text-sm text-muted">Nothing recorded in this period.</li> : null}
        </ul>
        <button className="btn-primary" onClick={() => shareReportPdf(r, label)}>Download PDF report</button>
        <button className="btn-outline" onClick={() => shareText('Money_records.csv', financeCsv(data.projects, data.payments, data.expenses), 'text/csv')}>Export to Excel (CSV)</button>

        <section className="rounded-lg border border-line bg-surface p-3">
          <p className="font-medium">Backup &amp; restore</p>
          <p className="mb-2 mt-0.5 text-[11px] text-muted">Money records and bill photos live only on this phone. Keep a backup file in a safe place (Files, Drive or WhatsApp to yourself).</p>
          <div className="grid grid-cols-2 gap-2">
            <button className="btn-outline !min-h-10 text-[13px]" onClick={async () => shareText('Finance_backup_with_bills.json', JSON.stringify(await buildBackup(true)), 'application/json')}>Backup with bills</button>
            <button className="btn-outline !min-h-10 text-[13px]" onClick={async () => shareText('Finance_backup.json', JSON.stringify(await buildBackup(false)), 'application/json')}>Backup without bills</button>
          </div>
          <button className="btn-outline mt-2 !min-h-10 text-[13px]" onClick={() => importRef.current?.click()}>Restore from backup</button>
          <input ref={importRef} type="file" className="hidden" aria-label="Choose backup file" onChange={async (e) => {
            const f = e.target.files?.[0]
            e.target.value = ''
            if (!f) return
            const p = parseBackup(await f.text())
            if (!p.ok) return setMsg(p.error)
            const n = await restoreBackup(p.file)
            setMsg(`Restored ${n.projects} projects`)
          }} />
        </section>
      </main>
    </div>
  )
}
