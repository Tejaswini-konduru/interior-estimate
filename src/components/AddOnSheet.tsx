import { useState } from 'react'
import { parseNum } from '../lib/unitForm'
import type { AddOn } from '../types'
import { Sheet } from './Sheet'

interface Props {
  /** Editing this add-on; omit to add a custom one. */
  addOn?: AddOn
  onSave: (v: { name: string; description: string; amount: number }) => void
  onDelete?: () => void
  onClose: () => void
}

/** Add a custom add-on, or edit the name, description and amount of one in the list. */
export function AddOnSheet({ addOn, onSave, onDelete, onClose }: Props) {
  const [name, setName] = useState(addOn?.name ?? '')
  const [description, setDescription] = useState(addOn?.description ?? '')
  const [amount, setAmount] = useState(addOn ? String(addOn.amount) : '')
  const [tried, setTried] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)

  const value = parseNum(amount)
  const error = !name.trim() ? 'Enter a name.' : value === undefined || value < 0 ? 'Enter an amount (0 or more).' : null

  const save = () => {
    setTried(true)
    if (error || value === undefined) return
    onSave({ name: name.trim(), description: description.trim(), amount: Math.round(value) })
  }

  return (
    <Sheet title={addOn ? 'Edit add-on' : 'Add custom add-on'} onClose={onClose}>
      <div className="flex flex-col gap-3">
        <label>
          <span className="mb-1 block text-xs text-muted">Name</span>
          <input
            className={`field ${tried && !name.trim() ? 'border-danger' : ''}`}
            value={name}
            maxLength={120}
            autoComplete="off"
            placeholder="e.g. Wall panelling"
            onChange={(e) => setName(e.target.value)}
          />
        </label>
        <label>
          <span className="mb-1 block text-xs text-muted">Short description (optional)</span>
          <input className="field" value={description} maxLength={200} autoComplete="off" onChange={(e) => setDescription(e.target.value)} />
        </label>
        <label>
          <span className="mb-1 block text-xs text-muted">Amount (₹)</span>
          <input
            className={`field num ${tried && (value === undefined || value < 0) ? 'border-danger' : ''}`}
            inputMode="decimal"
            autoComplete="off"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
          />
        </label>
        {tried && error ? (
          <p role="alert" className="text-xs text-danger">
            {error}
          </p>
        ) : null}

        {addOn?.custom && onDelete ? (
          confirmDelete ? (
            <div className="flex flex-col gap-2 rounded-lg border border-danger p-3">
              <p className="text-sm">Delete “{addOn.name}”? This cannot be undone.</p>
              <div className="flex gap-2">
                <button className="btn-danger" onClick={onDelete}>
                  Delete
                </button>
                <button className="btn-outline" onClick={() => setConfirmDelete(false)}>
                  Keep
                </button>
              </div>
            </div>
          ) : (
            <button className="btn-outline text-danger" onClick={() => setConfirmDelete(true)}>
              Delete add-on
            </button>
          )
        ) : null}

        <button className="btn-primary" onClick={save}>
          {addOn ? 'Save add-on' : 'Add'}
        </button>
      </div>
    </Sheet>
  )
}
