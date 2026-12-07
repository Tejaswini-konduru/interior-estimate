import { useMemo, useState } from 'react'
import { QUICK_PICK_SPACES, getSavedSpaces } from '../lib/spaces'
import { Sheet } from './Sheet'

interface Props {
  mode: 'add' | 'rename'
  initialName?: string
  /** Names already used in this estimate (checked case-insensitively). */
  usedNames: string[]
  onSubmit: (name: string, saveToList: boolean) => void
  onClose: () => void
}

/** Bottom sheet to add a custom space (Study room, Gym ...) or rename one. */
export function SpaceSheet({ mode, initialName = '', usedNames, onSubmit, onClose }: Props) {
  const [name, setName] = useState(initialName)
  const [saveToList, setSaveToList] = useState(false)
  const trimmed = name.trim()
  const used = useMemo(() => new Set(usedNames.map((n) => n.toLowerCase())), [usedNames])
  const clash = trimmed !== '' && used.has(trimmed.toLowerCase()) && trimmed.toLowerCase() !== initialName.toLowerCase()
  const picks = useMemo(() => {
    const all = [...getSavedSpaces(), ...QUICK_PICK_SPACES]
    return all.filter((n, i) => all.findIndex((m) => m.toLowerCase() === n.toLowerCase()) === i && !used.has(n.toLowerCase()))
  }, [used])

  const submit = () => {
    if (!trimmed || clash) return
    onSubmit(trimmed, saveToList)
  }

  return (
    <Sheet title={mode === 'add' ? 'Add custom space' : 'Rename space'} onClose={onClose}>
      <div className="flex flex-col gap-3">
        <label>
          <span className="mb-1 block text-xs text-muted">Space name</span>
          <input
            autoFocus
            className="field"
            value={name}
            maxLength={40}
            placeholder="e.g. Study room"
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && submit()}
          />
        </label>
        {clash ? <p className="text-xs text-danger">A space with this name is already in this estimate.</p> : null}

        {mode === 'add' && picks.length > 0 ? (
          <div>
            <p className="mb-1.5 text-xs text-muted">Quick picks</p>
            <div className="flex flex-wrap gap-2">
              {picks.map((p) => (
                <button key={p} className="min-h-10 rounded-lg border border-line bg-chip px-3 text-sm" onClick={() => setName(p)}>
                  {p}
                </button>
              ))}
            </div>
          </div>
        ) : null}

        {mode === 'add' ? (
          <fieldset>
            <legend className="mb-1.5 text-xs text-muted">Add to</legend>
            <div className="grid grid-cols-2 gap-1 rounded-lg bg-chip p-1 text-sm">
              {(
                [
                  [false, 'This estimate only'],
                  [true, 'Save to my space list'],
                ] as const
              ).map(([v, label]) => (
                <button
                  key={label}
                  role="radio"
                  aria-checked={saveToList === v}
                  onClick={() => setSaveToList(v)}
                  className={`min-h-10 rounded-md px-2 ${saveToList === v ? 'bg-ink font-medium text-gold' : 'text-muted'}`}
                >
                  {label}
                </button>
              ))}
            </div>
          </fieldset>
        ) : null}

        <div className="mt-1 flex flex-col gap-2">
          <button className="btn-primary disabled:opacity-50" disabled={!trimmed || clash} onClick={submit}>
            {mode === 'add' ? 'Add space' : 'Save name'}
          </button>
          <button className="btn-outline" onClick={onClose}>
            Cancel
          </button>
        </div>
      </div>
    </Sheet>
  )
}
