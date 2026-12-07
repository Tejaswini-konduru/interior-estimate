import { useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { Header } from '../components/Header'
import { Sheet } from '../components/Sheet'
import { formatDate, formatINR } from '../lib/format'
import { milestonePaid, projectMoney, signedINR, toneOf } from './calc'
import { deleteExpense, deleteProject, fdb, saveExpense, updateProject } from './db'
import { BillThumb, BillViewer, ExpenseSheet, MilestoneSheet, PaymentSheet } from './Sheets'
import type { Expense, Milestone, Payment, Project } from './types'

type Tab = 'overview' | 'income' | 'expenses' | 'bills'
const TABS: { id: Tab; label: string }[] = [
  { id: 'overview', label: 'Overview' },
  { id: 'income', label: 'Income' },
  { id: 'expenses', label: 'Expenses' },
  { id: 'bills', label: 'Bills' },
]
const digits = (s: string) => Number(s.replace(/[^\d]/g, '')) || 0

function Tile({ label, value, tone }: { label: string; value: string; tone?: string }) {
  return (
    <div className="rounded-lg border border-line bg-surface px-3 py-2">
      <p className="text-[11px] text-muted">{label}</p>
      <p className={`num text-base font-bold ${tone ?? ''}`}>{value}</p>
    </div>
  )
}

export default function ProjectDetail() {
  const { id } = useParams()
  const [params, setParams] = useSearchParams()
  const tab = (params.get('tab') as Tab) || 'overview'
  const data = useLiveQuery(async () => {
    const project = await fdb.projects.get(id!)
    if (!project) return null
    return {
      project,
      payments: (await fdb.payments.where('projectId').equals(id!).toArray()).sort((a, b) => a.date.localeCompare(b.date)),
      expenses: (await fdb.expenses.where('projectId').equals(id!).toArray()).sort((a, b) => b.date.localeCompare(a.date)),
    }
  }, [id])
  if (data === undefined) return null
  if (data === null) return (
    <div className="app-frame"><Header title="Project" back="/projects" /><p className="p-6 text-center text-sm text-muted">This project was not found.</p></div>
  )
  return (
    <div className="app-frame">
      <Header title={`${data.project.customerName} · ${data.project.houseNo}`} back="/projects" />
      <div role="tablist" className="sticky top-14 z-10 flex border-b border-line bg-bg text-[13px]">
        {TABS.map((t) => (
          <button key={t.id} role="tab" aria-selected={tab === t.id} onClick={() => setParams({ tab: t.id }, { replace: true })} className={`min-h-11 flex-1 ${tab === t.id ? 'border-b-2 border-gold font-bold' : 'text-muted'}`}>{t.label}</button>
        ))}
      </div>
      <main className="flex flex-1 flex-col gap-3 px-4 pb-10 pt-4">
        {tab === 'overview' ? <Overview {...data} /> : null}
        {tab === 'income' ? <Income {...data} /> : null}
        {tab === 'expenses' ? <Expenses {...data} /> : null}
        {tab === 'bills' ? <Bills {...data} /> : null}
      </main>
    </div>
  )
}

interface D { project: Project; payments: Payment[]; expenses: Expense[] }

function Overview({ project: p, payments, expenses }: D) {
  const navigate = useNavigate()
  const m = projectMoney(p, payments, expenses)
  const [edit, setEdit] = useState(false)
  const [del, setDel] = useState(false)
  const [contract, setContract] = useState(String(p.contractValue))
  const [remaining, setRemaining] = useState(p.expectedRemainingCost !== undefined ? String(p.expectedRemainingCost) : '')
  const pct = (a: number) => (m.contract > 0 ? Math.min(100, (a / m.contract) * 100) : 0)
  const saveRemaining = () => updateProject(p.id, (cur) => ({ ...cur, expectedRemainingCost: remaining.trim() === '' ? undefined : digits(remaining) }))
  return (
    <>
      <div className="rounded-lg border border-line bg-surface px-3 py-2">
        <div className="flex items-start justify-between">
          <div><p className="text-[11px] text-muted">Contract value{p.gstIncluded ? ' (incl. GST)' : ''}</p><p className="num text-2xl font-bold">{formatINR(m.contract)}</p></div>
          <button className="min-h-9 px-2 text-xs underline" onClick={() => setEdit(true)}>Edit</button>
        </div>
        <p className="text-[11px] text-muted">{p.projectName} · started {formatDate(p.startDate)}</p>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <Tile label="Received" value={formatINR(m.received)} tone="text-emerald-700 dark:text-emerald-400" />
        <Tile label="Balance due" value={formatINR(m.balance)} />
        <Tile label="Spent" value={formatINR(m.spent)} tone="text-danger" />
        <Tile label="Cash in hand" value={formatINR(m.cashInHand)} />
      </div>
      <section className="rounded-lg border border-gold bg-surface p-3" aria-label="Profit">
        <div className="flex justify-between text-sm"><span>Profit so far <span className="text-[11px] text-muted">(received − spent)</span></span><b className={`num ${toneOf(m.profitSoFar)}`}>{signedINR(m.profitSoFar, formatINR)}</b></div>
        <div className="mt-2 border-t border-line pt-2">
          <p className="text-[11px] text-muted">{m.expectedFinal ? 'Expected final profit' : 'Profit on contract if nothing more is spent'}</p>
          <p className={`num text-2xl font-bold ${toneOf(m.profitOnContract)}`}>{signedINR(m.profitOnContract, formatINR)} <span className="text-sm">· {m.marginOnContract.toFixed(1)}%</span></p>
          <p className="text-[11px] text-muted">Contract − spent{m.expectedFinal ? ' − still to spend' : ''}</p>
        </div>
        <label className="mt-2 flex items-center gap-2 text-xs text-muted">
          <span className="shrink-0">Still to spend (optional)</span>
          <input className="field num !py-1.5 text-sm" inputMode="numeric" aria-label="Still to spend" placeholder="Leave blank" value={remaining ? digits(remaining).toLocaleString('en-IN') : ''} onChange={(e) => setRemaining(e.target.value)} onBlur={saveRemaining} />
        </label>
      </section>
      <section className="rounded-lg border border-line bg-surface p-3 text-xs" aria-label="Received versus spent">
        <p className="mb-1.5 text-muted">Received vs spent (of contract)</p>
        <div className="mb-1.5 h-2 overflow-hidden rounded-full bg-chip"><div className="h-full bg-emerald-600" style={{ width: `${pct(m.received)}%` }} /></div>
        <div className="h-2 overflow-hidden rounded-full bg-chip"><div className="h-full bg-danger" style={{ width: `${pct(m.spent)}%` }} /></div>
      </section>
      {m.byCategory.length > 0 ? (
        <section className="rounded-lg border border-line bg-surface p-3 text-sm" aria-label="Spending by category">
          <p className="mb-1 text-xs text-muted">Where the money went</p>
          {m.byCategory.map((c) => (
            <div key={c.category} className="py-1">
              <div className="flex justify-between"><span>{c.category}</span><span className="num">{formatINR(c.amount)} <span className="text-[11px] text-muted">{Math.round(c.share * 100)}%</span></span></div>
              <div className="mt-0.5 h-1.5 overflow-hidden rounded-full bg-chip"><div className="h-full bg-gold" style={{ width: `${c.share * 100}%` }} /></div>
            </div>
          ))}
        </section>
      ) : null}
      <div className="flex flex-col gap-2">
        <Link to={`/estimate/${p.estimateId}/summary`} className="btn-outline !min-h-11 text-[13px]">View estimate</Link>
        <button className="btn-outline !min-h-11 text-[13px]" onClick={() => updateProject(p.id, (cur) => ({ ...cur, status: cur.status === 'running' ? 'completed' : 'running' }))}>
          {p.status === 'running' ? 'Mark project completed' : 'Reopen project'}
        </button>
        <button className="btn-outline !min-h-11 text-[13px] text-danger" onClick={() => setDel(true)}>Delete project</button>
      </div>
      {edit ? (
        <Sheet title="Contract value" onClose={() => setEdit(false)}>
          <p className="mb-2 text-xs text-muted">Change this if the customer agreed a different final amount. Payment stages keep their own amounts.</p>
          <input className="field num mb-3 text-xl font-bold" inputMode="numeric" aria-label="Contract value" value={contract ? digits(contract).toLocaleString('en-IN') : ''} onChange={(e) => setContract(e.target.value)} />
          <div className="flex flex-col gap-2 pb-3">
            <button className="btn-primary" onClick={async () => { if (digits(contract)) { await updateProject(p.id, (cur) => ({ ...cur, contractValue: digits(contract) })); setEdit(false) } }}>Save</button>
            <button className="btn-outline" onClick={() => setEdit(false)}>Cancel</button>
          </div>
        </Sheet>
      ) : null}
      {del ? (
        <ConfirmDialog title="Delete this project?" danger confirmLabel="Delete project and its money records" onCancel={() => setDel(false)} onConfirm={async () => { await deleteProject(p.id); navigate('/projects') }}>
          <p>All payments, expenses and bill photos of this project are removed from this phone. The estimate itself is not deleted.</p>
        </ConfirmDialog>
      ) : null}
    </>
  )
}

function Income({ project: p, payments }: D) {
  const [pay, setPay] = useState<{ initial?: Payment; preset?: Milestone } | null>(null)
  const [ms, setMs] = useState<{ initial?: Milestone } | null>(null)
  const other = payments.filter((x) => !x.milestoneId || !p.milestones.some((m) => m.id === x.milestoneId))
  const setMilestones = (next: Milestone[]) => updateProject(p.id, (cur) => ({ ...cur, milestones: next }))
  const row = (x: Payment) => (
    <button key={x.id} onClick={() => setPay({ initial: x })} className="flex w-full items-center justify-between rounded-md bg-chip px-3 py-2 text-left text-xs" aria-label={`Payment ${formatINR(x.amount)}`}>
      <span>{formatDate(x.date)} · {x.mode.toUpperCase()}{x.note ? ` · ${x.note}` : ''}</span>
      <b className="num text-emerald-700 dark:text-emerald-400">{formatINR(x.amount)}</b>
    </button>
  )
  return (
    <>
      <button className="btn-primary" onClick={() => setPay({})}>+ Add payment received</button>
      {p.milestones.length === 0 ? <p className="rounded-lg border border-dashed border-line p-4 text-center text-sm text-muted">No payment stages. Add your stages (advance, carpentry ...) to see what is due.</p> : null}
      {p.milestones.map((m) => {
        const paid = milestonePaid(m, payments)
        const done = paid >= m.amount
        return (
          <section key={m.id} className="rounded-lg border border-line bg-surface p-3" aria-label={m.label}>
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0"><p className="text-sm font-medium">{m.label}</p>{m.note ? <p className="text-[11px] text-muted">{m.note}</p> : null}</div>
              <div className="shrink-0 text-right"><p className="num text-sm font-bold">{formatINR(m.amount)}</p><p className={`text-[11px] ${done ? 'text-emerald-700 dark:text-emerald-400' : 'text-muted'}`}>{done ? '✓ Paid' : paid ? `${formatINR(paid)} received` : 'Pending'}</p></div>
            </div>
            <div className="mt-2 flex flex-col gap-1">{payments.filter((x) => x.milestoneId === m.id).map(row)}</div>
            <div className="mt-2 flex gap-2">
              {!done ? <button className="btn-outline !min-h-9 text-[13px]" onClick={() => setPay({ preset: m })}>Add payment</button> : null}
              <button className="btn-outline !min-h-9 !w-auto px-3 text-[13px]" aria-label={`Edit stage ${m.label}`} onClick={() => setMs({ initial: m })}>Edit</button>
            </div>
          </section>
        )
      })}
      {other.length ? (
        <section className="rounded-lg border border-line bg-surface p-3"><p className="mb-1.5 text-xs text-muted">Other income (extra work)</p><div className="flex flex-col gap-1">{other.map((x) => <div key={x.id}><p className="text-[11px] text-muted">{x.label}</p>{row(x)}</div>)}</div></section>
      ) : null}
      <button className="btn-outline border-dashed" onClick={() => setMs({})}>+ Add payment stage</button>
      {pay ? (
        <PaymentSheet project={p} payments={payments} initial={pay.initial} preset={pay.preset} onClose={() => setPay(null)}
          onSave={async (x) => { await fdb.payments.put(x); await updateProject(p.id, (c) => c); setPay(null) }}
          onDelete={pay.initial ? async () => { await fdb.payments.delete(pay.initial!.id); setPay(null) } : undefined} />
      ) : null}
      {ms ? (
        <MilestoneSheet initial={ms.initial} onClose={() => setMs(null)}
          onSave={(m) => { setMilestones(ms.initial ? p.milestones.map((x) => (x.id === m.id ? m : x)) : [...p.milestones, m]); setMs(null) }}
          onDelete={ms.initial ? () => { setMilestones(p.milestones.filter((x) => x.id !== ms.initial!.id)); setMs(null) } : undefined} />
      ) : null}
    </>
  )
}

function ExpenseRow({ x, onOpen, onBill }: { x: Expense; onOpen: () => void; onBill: () => void }) {
  return (
    <div className="flex items-center gap-2 rounded-lg border border-line bg-surface p-2.5">
      {x.billId ? <BillThumb billId={x.billId} onOpen={onBill} /> : null}
      <button onClick={onOpen} className="flex min-w-0 flex-1 items-center justify-between gap-2 text-left" aria-label={`Expense ${x.category} ${formatINR(x.amount)}`}>
        <span className="min-w-0">
          <span className="block truncate text-sm">{x.paidTo || x.category}</span>
          <span className="block truncate text-[11px] text-muted">{formatDate(x.date)} · {x.category}{x.room ? ` · ${x.room}` : ''}{x.note ? ` · ${x.note}` : ''}</span>
          {x.unpaid ? <span className="mt-0.5 inline-block rounded bg-amber-100 px-1.5 text-[10px] text-amber-900">To pay{x.payBy ? ` by ${formatDate(x.payBy)}` : ''}</span> : null}
        </span>
        <b className="num shrink-0 text-sm">{formatINR(x.amount)}</b>
      </button>
    </div>
  )
}

function Expenses({ project: p, expenses }: D) {
  const [view, setView] = useState<'category' | 'date'>('category')
  const [sheet, setSheet] = useState<{ initial?: Expense } | null>(null)
  const [bill, setBill] = useState<string | null>(null)
  const [open, setOpen] = useState<string | null>(null)
  const total = expenses.reduce((s, x) => s + x.amount, 0)
  const groups = [...new Set(expenses.map((x) => x.category))]
    .map((c) => ({ c, list: expenses.filter((x) => x.category === c) }))
    .map((g) => ({ ...g, sum: g.list.reduce((s, x) => s + x.amount, 0) }))
    .sort((a, b) => b.sum - a.sum)
  return (
    <>
      <button className="btn-primary" onClick={() => setSheet({})}>+ Add expense</button>
      <div className="grid grid-cols-2 gap-1 rounded-lg bg-chip p-1 text-sm">
        {(['category', 'date'] as const).map((v) => <button key={v} aria-pressed={view === v} onClick={() => setView(v)} className={`min-h-9 rounded-md ${view === v ? 'bg-ink font-medium text-gold' : 'text-muted'}`}>{v === 'category' ? 'By category' : 'By date'}</button>)}
      </div>
      {expenses.length === 0 ? <p className="rounded-lg border border-dashed border-line p-6 text-center text-sm text-muted">No expenses yet.</p> : null}
      {view === 'category'
        ? groups.map((g) => (
            <div key={g.c} className="flex flex-col gap-1.5">
              <button className="flex items-center justify-between rounded-lg border border-line bg-surface px-3 py-3 text-left" aria-expanded={open === g.c} onClick={() => setOpen(open === g.c ? null : g.c)}>
                <span><span className="block text-[15px]">{g.c}</span><span className="text-[11px] text-muted">{g.list.length} {g.list.length === 1 ? 'entry' : 'entries'}</span></span>
                <b className="num">{formatINR(g.sum)}</b>
              </button>
              {open === g.c ? g.list.map((x) => <ExpenseRow key={x.id} x={x} onOpen={() => setSheet({ initial: x })} onBill={() => setBill(x.billId!)} />) : null}
            </div>
          ))
        : expenses.map((x) => <ExpenseRow key={x.id} x={x} onOpen={() => setSheet({ initial: x })} onBill={() => setBill(x.billId!)} />)}
      {expenses.length ? <div className="flex justify-between rounded-lg border border-gold bg-surface px-3 py-3"><b>Total spent</b><b className="num">{formatINR(total)}</b></div> : null}
      {sheet ? (
        <ExpenseSheet project={p} initial={sheet.initial} onClose={() => setSheet(null)} onOpenBill={(b) => setBill(b)}
          onSave={async (x, b) => { await saveExpense(x, b); setSheet(null) }}
          onDelete={sheet.initial ? async () => { await deleteExpense(sheet.initial!.id); setSheet(null) } : undefined} />
      ) : null}
      {bill ? <BillViewer billId={bill} title={p.customerName} onClose={() => setBill(null)} /> : null}
    </>
  )
}

function Bills({ expenses }: D) {
  const [cat, setCat] = useState('')
  const [bill, setBill] = useState<Expense | null>(null)
  const withBills = expenses.filter((x) => x.billId)
  const cats = [...new Set(withBills.map((x) => x.category))]
  const shown = withBills.filter((x) => !cat || x.category === cat)
  if (withBills.length === 0) return <p className="rounded-lg border border-dashed border-line p-6 text-center text-sm text-muted">No bill photos yet. Add one when you record an expense.</p>
  return (
    <>
      <div className="flex flex-wrap gap-1.5">
        <button aria-pressed={cat === ''} onClick={() => setCat('')} className={`min-h-9 rounded-full border px-3 text-[13px] ${cat === '' ? 'border-ink bg-ink text-gold' : 'border-line'}`}>All {withBills.length}</button>
        {cats.map((c) => <button key={c} aria-pressed={cat === c} onClick={() => setCat(c)} className={`min-h-9 rounded-full border px-3 text-[13px] ${cat === c ? 'border-ink bg-ink text-gold' : 'border-line'}`}>{c}</button>)}
      </div>
      <ul className="grid grid-cols-3 gap-2">
        {shown.map((x) => (
          <li key={x.id} className="flex flex-col items-center gap-1 text-center text-[11px]">
            <div className="aspect-square w-full"><BillThumb big billId={x.billId!} onOpen={() => setBill(x)} /></div>
            <span className="num font-medium">{formatINR(x.amount)}</span>
            <span className="text-muted">{formatDate(x.date)}</span>
          </li>
        ))}
      </ul>
      {bill ? <BillViewer billId={bill.billId!} title={`${bill.paidTo || bill.category} ${formatINR(bill.amount)}`} onClose={() => setBill(null)} /> : null}
    </>
  )
}
