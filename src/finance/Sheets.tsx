import { useEffect, useRef, useState } from 'react'
import { Sheet } from '../components/Sheet'
import { formatINR, todayISO } from '../lib/format'
import { newId } from '../lib/id'
import { compressImage } from './bills'
import { addCategory, fdb, getCategories } from './db'
import { milestonePaid } from './calc'
import { PAY_MODES, type Expense, type Milestone, type Payment, type PayMode, type Project } from './types'

const digits = (s: string) => Number(s.replace(/[^\d]/g, '')) || 0
const field = 'field'
const Chip = ({ on, children, onClick, label }: { on: boolean; children: React.ReactNode; onClick: () => void; label?: string }) => (
  <button type="button" aria-pressed={on} aria-label={label} onClick={onClick} className={`min-h-9 rounded-full border px-3 text-[13px] ${on ? 'border-ink bg-ink font-medium text-gold' : 'border-line bg-surface text-fg'}`}>
    {children}
  </button>
)

/** Thumbnail of a stored bill photo */
export function BillThumb({ billId, onOpen, big }: { billId: string; onOpen: () => void; big?: boolean }) {
  const [url, setUrl] = useState<string | null>(null)
  useEffect(() => {
    let u: string | null = null
    let alive = true
    fdb.bills.get(billId).then((b) => {
      if (b && alive) {
        u = URL.createObjectURL(b.blob)
        setUrl(u)
      }
    })
    return () => {
      alive = false
      if (u) URL.revokeObjectURL(u)
    }
  }, [billId])
  const size = big ? 'h-full w-full' : 'h-11 w-11'
  if (!url) return <span className={`${size} rounded-md bg-chip`} />
  return (
    <button aria-label="View bill" onClick={(ev) => { ev.stopPropagation(); onOpen() }} className={`${size} shrink-0 overflow-hidden rounded-md border border-line`}>
      <img src={url} alt="Bill" className="h-full w-full object-cover" />
    </button>
  )
}

/** Full-screen bill with zoom, share and remove */
export function BillViewer({ billId, title, onClose, onRemove }: { billId: string; title: string; onClose: () => void; onRemove?: () => void }) {
  const [url, setUrl] = useState<string | null>(null)
  const [zoom, setZoom] = useState(false)
  const blob = useRef<Blob | null>(null)
  useEffect(() => {
    let u: string | null = null
    fdb.bills.get(billId).then((b) => {
      if (b) {
        blob.current = b.blob
        u = URL.createObjectURL(b.blob)
        setUrl(u)
      }
    })
    return () => {
      if (u) URL.revokeObjectURL(u)
    }
  }, [billId])
  const share = async () => {
    if (!blob.current) return
    const file = new File([blob.current], `${title.replace(/[^\p{L}\p{N} ._-]/gu, '') || 'Bill'}.jpg`, { type: 'image/jpeg' })
    const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean }
    if (nav.canShare?.({ files: [file] })) {
      try {
        await nav.share({ files: [file] })
      } catch {
        // cancelled
      }
      return
    }
    const a = document.createElement('a')
    a.href = url!
    a.download = file.name
    a.click()
  }
  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-black/95" role="dialog" aria-label="Bill">
      <div className="flex items-center justify-between px-4 py-3 text-sm text-white">
        <span className="truncate">{title}</span>
        <button onClick={onClose} className="min-h-11 px-3" aria-label="Close bill">✕ Close</button>
      </div>
      <div className="flex-1 overflow-auto" onClick={() => setZoom(!zoom)}>
        {url ? <img src={url} alt="Bill" className={zoom ? 'max-w-none' : 'mx-auto max-h-full max-w-full object-contain'} style={zoom ? { width: '200%' } : undefined} /> : null}
      </div>
      <div className="flex gap-2 p-3">
        <button className="btn-outline !bg-transparent !text-white" onClick={share}>Share</button>
        {onRemove ? <button className="btn-outline !bg-transparent !text-danger" onClick={onRemove}>Remove photo</button> : null}
      </div>
    </div>
  )
}

export function ExpenseSheet({ project, initial, onSave, onClose, onDelete, onOpenBill }: {
  project: Project
  initial?: Expense
  onSave: (x: Expense, bill?: Blob | null) => Promise<void>
  onClose: () => void
  onDelete?: () => void
  onOpenBill?: (billId: string) => void
}) {
  const [amount, setAmount] = useState(initial ? String(initial.amount) : '')
  const [category, setCategory] = useState(initial?.category ?? '')
  const [paidTo, setPaidTo] = useState(initial?.paidTo ?? '')
  const [date, setDate] = useState(initial?.date ?? todayISO())
  const [room, setRoom] = useState(initial?.room ?? '')
  const [note, setNote] = useState(initial?.note ?? '')
  const [unpaid, setUnpaid] = useState(!!initial?.unpaid)
  const [payBy, setPayBy] = useState(initial?.payBy ?? '')
  const [bill, setBill] = useState<Blob | null | undefined>(undefined) // undefined = unchanged, null = removed
  const [cats, setCats] = useState<string[]>([])
  const [newCat, setNewCat] = useState('')
  const [tried, setTried] = useState(false)
  const [busy, setBusy] = useState(false)
  const file = useRef<HTMLInputElement>(null)
  useEffect(() => { getCategories().then(setCats) }, [])
  const hasBill = bill ? true : bill === null ? false : !!initial?.billId
  const err = (bad: boolean) => (tried && bad ? 'border-danger' : '')

  const save = async () => {
    setTried(true)
    if (!digits(amount) || !category) return
    setBusy(true)
    const x: Expense = {
      id: initial?.id ?? newId(),
      projectId: project.id,
      amount: digits(amount),
      category,
      paidTo: paidTo.trim() || undefined,
      date: date || todayISO(),
      room: room.trim() || undefined,
      note: note.trim() || undefined,
      billId: initial?.billId,
      unpaid: unpaid || undefined,
      payBy: unpaid && payBy ? payBy : undefined,
      paidOn: initial?.paidOn,
    }
    await onSave(x, bill)
  }

  return (
    <Sheet title={initial ? 'Edit expense' : 'Add expense'} onClose={onClose}>
      <div className="flex flex-col gap-3 pb-3">
        <label>
          <span className="mb-1 block text-xs text-muted">Amount (₹) *</span>
          <input className={`${field} num text-xl font-bold ${err(!digits(amount))}`} inputMode="numeric" aria-label="Amount" value={amount ? digits(amount).toLocaleString('en-IN') : ''} onChange={(ev) => setAmount(ev.target.value)} autoFocus />
        </label>
        <div>
          <span className="mb-1 block text-xs text-muted">Category *</span>
          <div className={`flex flex-wrap gap-1.5 rounded-lg ${tried && !category ? 'ring-1 ring-danger' : ''}`}>
            {cats.map((c) => <Chip key={c} on={category === c} onClick={() => setCategory(c)}>{c}</Chip>)}
          </div>
          <div className="mt-2 flex gap-2">
            <input className={field} placeholder="+ New category" aria-label="New category" value={newCat} onChange={(ev) => setNewCat(ev.target.value)} />
            <button className="btn-outline !w-auto px-4" onClick={async () => { const n = newCat.trim(); if (!n) return; await addCategory(n); setCats(await getCategories()); setCategory(n); setNewCat('') }}>Add</button>
          </div>
        </div>
        <label>
          <span className="mb-1 block text-xs text-muted">Paid to (optional)</span>
          <input className={field} aria-label="Paid to" value={paidTo} onChange={(ev) => setPaidTo(ev.target.value)} autoComplete="off" />
        </label>
        <div className="flex gap-2">
          <label className="flex-1">
            <span className="mb-1 block text-xs text-muted">Date</span>
            <input type="date" className={field} aria-label="Date" value={date} onChange={(ev) => setDate(ev.target.value)} />
          </label>
          <label className="flex-1">
            <span className="mb-1 block text-xs text-muted">Room (optional)</span>
            <input className={field} aria-label="Room" value={room} onChange={(ev) => setRoom(ev.target.value)} autoComplete="off" />
          </label>
        </div>
        <label>
          <span className="mb-1 block text-xs text-muted">Note</span>
          <input className={field} aria-label="Note" value={note} onChange={(ev) => setNote(ev.target.value)} autoComplete="off" />
        </label>
        <label className="flex items-center justify-between gap-3 text-sm">
          <span>Not paid yet (pay later)<span className="block text-[11px] text-muted">Counts as cost now and shows under Bills to pay</span></span>
          <input type="checkbox" className="h-6 w-6" aria-label="Not paid yet" checked={unpaid} onChange={(ev) => setUnpaid(ev.target.checked)} />
        </label>
        {unpaid ? (
          <label>
            <span className="mb-1 block text-xs text-muted">Pay by</span>
            <input type="date" className={field} aria-label="Pay by" value={payBy} onChange={(ev) => setPayBy(ev.target.value)} />
          </label>
        ) : null}
        <div className="flex items-center gap-2">
          <input ref={file} type="file" accept="image/*" className="hidden" aria-label="Bill photo" onChange={async (ev) => { const f = ev.target.files?.[0]; if (f) setBill(await compressImage(f)); ev.target.value = '' }} />
          <button className="btn-outline" onClick={() => file.current?.click()}>{hasBill ? '📷 Replace bill photo' : '📷 Add bill photo'}</button>
          {hasBill && initial?.billId && bill === undefined && onOpenBill ? <button className="btn-outline !w-auto px-4" onClick={() => onOpenBill(initial.billId!)}>View</button> : null}
          {hasBill ? <button className="btn-outline !w-auto px-4 text-danger" aria-label="Remove bill photo" onClick={() => setBill(null)}>✕</button> : null}
        </div>
        {bill ? <p className="text-xs text-muted">Photo ready ({Math.round(bill.size / 1024)} KB). It is saved with the expense.</p> : null}
        <button className="btn-primary" disabled={busy} onClick={save}>Save expense</button>
        {onDelete ? <button className="btn-outline text-danger" onClick={onDelete}>Delete expense</button> : null}
      </div>
    </Sheet>
  )
}

export function PaymentSheet({ project, payments, initial, preset, onSave, onClose, onDelete }: {
  project: Project
  payments: Payment[]
  initial?: Payment
  preset?: Milestone
  onSave: (x: Payment) => Promise<void>
  onClose: () => void
  onDelete?: () => void
}) {
  const ms = project.milestones
  const firstOpen = ms.find((m) => milestonePaid(m, payments) < m.amount)
  const start = initial?.milestoneId ?? preset?.id ?? (initial ? '' : firstOpen?.id ?? '')
  const [milestoneId, setMilestoneId] = useState(start)
  const m = ms.find((x) => x.id === milestoneId)
  const due = m ? Math.max(0, m.amount - milestonePaid(m, payments.filter((p) => p.id !== initial?.id))) : 0
  const [amount, setAmount] = useState(initial ? String(initial.amount) : due ? String(due) : '')
  const [date, setDate] = useState(initial?.date ?? todayISO())
  const [mode, setMode] = useState<PayMode>(initial?.mode ?? 'upi')
  const [label, setLabel] = useState(initial?.label ?? '')
  const [note, setNote] = useState(initial?.note ?? '')
  const [tried, setTried] = useState(false)
  const [busy, setBusy] = useState(false)
  const pickMilestone = (id: string) => {
    setMilestoneId(id)
    const mm = ms.find((x) => x.id === id)
    if (mm && !initial) setAmount(String(Math.max(0, mm.amount - milestonePaid(mm, payments))))
  }
  const save = async () => {
    setTried(true)
    if (!digits(amount) || (!milestoneId && !label.trim())) return
    setBusy(true)
    await onSave({ id: initial?.id ?? newId(), projectId: project.id, milestoneId: milestoneId || undefined, label: milestoneId ? undefined : label.trim(), amount: digits(amount), date: date || todayISO(), mode, note: note.trim() || undefined })
  }
  return (
    <Sheet title={initial ? 'Edit payment' : 'Add payment received'} onClose={onClose}>
      <div className="flex flex-col gap-3 pb-3">
        <div>
          <span className="mb-1 block text-xs text-muted">For</span>
          <div className="flex flex-wrap gap-1.5">
            {ms.map((x) => <Chip key={x.id} on={milestoneId === x.id} onClick={() => pickMilestone(x.id)}>{x.label}</Chip>)}
            <Chip on={milestoneId === ''} onClick={() => { setMilestoneId(''); }}>Extra work / other</Chip>
          </div>
        </div>
        {milestoneId === '' ? (
          <label>
            <span className="mb-1 block text-xs text-muted">What is it for? *</span>
            <input className={`${field} ${tried && !label.trim() ? 'border-danger' : ''}`} aria-label="Income label" value={label} onChange={(ev) => setLabel(ev.target.value)} placeholder="e.g. Extra ceiling work" />
          </label>
        ) : <p className="text-xs text-muted">Due for this stage: {formatINR(due)}</p>}
        <label>
          <span className="mb-1 block text-xs text-muted">Amount received (₹) *</span>
          <input className={`${field} num text-xl font-bold ${tried && !digits(amount) ? 'border-danger' : ''}`} inputMode="numeric" aria-label="Amount received" value={amount ? digits(amount).toLocaleString('en-IN') : ''} onChange={(ev) => setAmount(ev.target.value)} />
        </label>
        <label>
          <span className="mb-1 block text-xs text-muted">Date</span>
          <input type="date" className={field} aria-label="Date received" value={date} onChange={(ev) => setDate(ev.target.value)} />
        </label>
        <div>
          <span className="mb-1 block text-xs text-muted">Mode</span>
          <div className="flex flex-wrap gap-1.5">{PAY_MODES.map((x) => <Chip key={x.id} on={mode === x.id} onClick={() => setMode(x.id)}>{x.label}</Chip>)}</div>
        </div>
        <label>
          <span className="mb-1 block text-xs text-muted">Note (optional)</span>
          <input className={field} aria-label="Payment note" value={note} onChange={(ev) => setNote(ev.target.value)} />
        </label>
        <button className="btn-primary" disabled={busy} onClick={save}>Save payment</button>
        {onDelete ? <button className="btn-outline text-danger" onClick={onDelete}>Delete payment</button> : null}
      </div>
    </Sheet>
  )
}

export function MilestoneSheet({ initial, onSave, onClose, onDelete }: { initial?: Milestone; onSave: (m: Milestone) => void; onClose: () => void; onDelete?: () => void }) {
  const [label, setLabel] = useState(initial?.label ?? '')
  const [amount, setAmount] = useState(initial ? String(initial.amount) : '')
  const [note, setNote] = useState(initial?.note ?? '')
  const [tried, setTried] = useState(false)
  return (
    <Sheet title={initial ? 'Edit payment stage' : 'Add payment stage'} onClose={onClose}>
      <div className="flex flex-col gap-3 pb-3">
        <label>
          <span className="mb-1 block text-xs text-muted">Name *</span>
          <input className={`${field} ${tried && !label.trim() ? 'border-danger' : ''}`} aria-label="Stage name" value={label} onChange={(ev) => setLabel(ev.target.value)} placeholder="e.g. 30% Carpentry complete" />
        </label>
        <label>
          <span className="mb-1 block text-xs text-muted">Amount due (₹) *</span>
          <input className={`${field} num ${tried && !digits(amount) ? 'border-danger' : ''}`} inputMode="numeric" aria-label="Stage amount" value={amount ? digits(amount).toLocaleString('en-IN') : ''} onChange={(ev) => setAmount(ev.target.value)} />
        </label>
        <label>
          <span className="mb-1 block text-xs text-muted">Note (optional)</span>
          <input className={field} aria-label="Stage note" value={note} onChange={(ev) => setNote(ev.target.value)} />
        </label>
        <button className="btn-primary" onClick={() => { setTried(true); if (label.trim() && digits(amount)) onSave({ id: initial?.id ?? newId(), label: label.trim(), amount: digits(amount), percent: initial?.percent, note: note.trim() || undefined }) }}>Save stage</button>
        {onDelete ? <button className="btn-outline text-danger" onClick={onDelete}>Delete stage</button> : null}
      </div>
    </Sheet>
  )
}
