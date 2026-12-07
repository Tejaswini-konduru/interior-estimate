import { useEffect, useState } from 'react'
import { Header } from '../components/Header'
import { addOnsFor } from '../data/defaultAddOns'
import { getDefaultAddOns, saveDefaultAddOns, type DefaultAddOn } from '../lib/profile'

export default function DefaultAddOns() {
  const [list, setList] = useState<DefaultAddOn[] | null>(null)
  useEffect(() => {
    getDefaultAddOns().then((l) => setList(l ?? addOnsFor('apartment').map((a) => ({ ...a }))))
  }, [])
  if (!list) return null
  const update = (next: DefaultAddOn[]) => {
    setList(next)
    saveDefaultAddOns(next.filter((a) => a.name.trim()))
  }
  const set = (i: number, patch: Partial<DefaultAddOn>) => update(list.map((a, k) => (k === i ? { ...a, ...patch } : a)))

  return (
    <div className="app-frame">
      <Header title="Default add-ons" back="/settings/profile" right="Saved automatically" />
      <main className="flex flex-1 flex-col gap-3 px-4 pb-8 pt-4">
        <p className="text-xs text-muted">The additional works every <b className="text-fg">new</b> estimate starts with (all switched off). Estimates you already made are not changed.</p>
        {list.length === 0 ? <p className="rounded-lg bg-chip px-3 py-2 text-sm text-muted">No add-ons yet. Add your usual extra works, such as ceiling, electrical, paint or flooring.</p> : null}
        {list.map((a, i) => (
          <div key={i} className="flex flex-col gap-2 rounded-lg border border-line bg-surface p-3">
            <input className="field" placeholder="Work name" aria-label={`Add-on ${i + 1} name`} value={a.name} onChange={(e) => set(i, { name: e.target.value })} />
            <input className="field" placeholder="Details (optional)" aria-label={`Add-on ${i + 1} details`} value={a.description ?? ''} onChange={(e) => set(i, { description: e.target.value || undefined })} />
            <div className="flex gap-2">
              <input
                className="field num flex-1"
                inputMode="numeric"
                placeholder="Amount ₹"
                aria-label={`Add-on ${i + 1} amount`}
                value={a.amount ? String(a.amount) : ''}
                onChange={(e) => set(i, { amount: Number(e.target.value.replace(/\D/g, '')) || 0 })}
              />
              <button className="btn-outline !w-auto !min-h-11 px-4 text-danger" aria-label={`Remove add-on ${i + 1}`} onClick={() => update(list.filter((_, k) => k !== i))}>
                Remove
              </button>
            </div>
          </div>
        ))}
        <button className="btn-outline" onClick={() => setList([...list, { name: '', amount: 0 }])}>
          + Add a work
        </button>
      </main>
    </div>
  )
}
