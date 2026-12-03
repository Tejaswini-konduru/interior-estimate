import type { ReactNode } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { getEstimate, updateEstimate } from '../db'
import type { Estimate } from '../types'
import { ConfirmDialog } from './ConfirmDialog'
import { Header } from './Header'

/**
 * Loads an estimate by id and hands it to the screen. Handles "not found", and asks before
 * editing a Final estimate (confirming returns it to Draft).
 */
export function EstimateShell({ id, children, allowFinal }: { id: string; children: (e: Estimate) => ReactNode; /** Show a Final estimate as it is (the Summary screen does its own read-only view). */ allowFinal?: boolean }) {
  const navigate = useNavigate()
  const e = useLiveQuery(async () => (await getEstimate(id)) ?? null, [id])

  if (e === undefined) return null
  if (e === null) {
    return (
      <div className="app-frame">
        <Header title="Estimate" back="/open" />
        <main className="flex flex-1 flex-col items-center justify-center gap-3 px-6 text-center">
          <p className="text-sm text-muted">This estimate could not be found on this device.</p>
          <Link to="/open" className="btn-outline max-w-xs">
            Open existing
          </Link>
        </main>
      </div>
    )
  }
  if (e.status === 'final' && !allowFinal) {
    return (
      <div className="app-frame">
        <Header title={`${e.customerName} · ${e.houseNo}`} back="/open" />
        <ConfirmDialog
          title="Edit this Final estimate?"
          confirmLabel="Edit estimate"
          onCancel={() => navigate('/open')}
          onConfirm={() => updateEstimate(id, (cur) => ({ ...cur, status: 'draft' }))}
        >
          <p>This estimate is marked Final. Editing it will change it back to a Draft.</p>
        </ConfirmDialog>
      </div>
    )
  }
  return <>{children(e)}</>
}
