import { useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { updateEstimate } from '../db'
import { roomStatus, roomTotal, roomsDone, sectionA, type RoomStatus } from '../lib/calc'
import { formatINR, formatNumber } from '../lib/format'
import { newId } from '../lib/id'
import { applySetup, rememberSpace } from '../lib/spaces'
import type { Estimate, Room } from '../types'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { Footer, TotalBar } from '../components/Controls'
import { EstimateShell } from '../components/EstimateShell'
import { Header } from '../components/Header'
import { SavedBadge } from '../components/SavedBadge'
import { SpaceSheet } from '../components/SpaceSheet'
import { useStep } from '../hooks/useStep'

const STATUS: Record<RoomStatus, { label: string; cls: string }> = {
  start: { label: 'Start', cls: 'badge-start' },
  in_progress: { label: 'In progress', cls: 'badge-draft' },
  done: { label: 'Done', cls: 'badge-final' },
}

function RoomsInner({ e }: { e: Estimate }) {
  const navigate = useNavigate()
  useStep(e, 3, undefined)

  const [warn, setWarn] = useState(false)
  const [adding, setAdding] = useState(false)

  // Drag to reorder: `order` holds the live order while a handle is being dragged.
  const [order, setOrder] = useState<string[] | null>(null)
  const orderRef = useRef<string[] | null>(null)
  const dragId = useRef<string | null>(null)
  const [draggedId, setDraggedId] = useState<string | null>(null)
  const rowRefs = useRef(new Map<string, HTMLLIElement>())

  const rooms: Room[] = order ? order.map((id) => e.rooms.find((r) => r.id === id)).filter((r): r is Room => !!r) : e.rooms
  const done = roomsDone(e.rooms)

  const persistOrder = (ids: string[]) =>
    updateEstimate(e.id, (cur) => {
      const ordered = ids.map((id) => cur.rooms.find((r) => r.id === id)).filter((r): r is Room => !!r)
      const rest = cur.rooms.filter((r) => !ids.includes(r.id))
      return { ...cur, rooms: [...ordered, ...rest] }
    })

  const move = (ids: string[], id: string, to: number) => {
    const from = ids.indexOf(id)
    if (from === -1 || to < 0 || to >= ids.length || to === from) return ids
    const next = ids.slice()
    next.splice(from, 1)
    next.splice(to, 0, id)
    return next
  }

  const onHandleMove = (ev: React.PointerEvent) => {
    const id = dragId.current
    const ids = orderRef.current
    if (!id || !ids) return
    let to = ids.length - 1
    for (let i = 0; i < ids.length; i++) {
      const el = rowRefs.current.get(ids[i])
      if (!el) continue
      const r = el.getBoundingClientRect()
      if (ev.clientY < r.top + r.height / 2) {
        to = i
        break
      }
    }
    const next = move(ids, id, to)
    if (next !== ids) {
      orderRef.current = next
      setOrder(next)
    }
  }

  const endDrag = async () => {
    const ids = orderRef.current
    if (!dragId.current || !ids) return
    dragId.current = null
    setDraggedId(null)
    if (ids.join() !== e.rooms.map((r) => r.id).join()) await persistOrder(ids)
    orderRef.current = null
    setOrder(null)
  }

  const goNext = async () => {
    await updateEstimate(e.id, (cur) => ({ ...cur, currentStep: 4, currentRoomId: undefined }))
    navigate(`/estimate/${e.id}/addons`)
  }

  const empties = e.rooms.filter((r) => r.units.length === 0)

  return (
    <div className="app-frame">
      <Header title="Rooms" back={`/estimate/${e.id}/setup`} right={<SavedBadge step={3} />} />
      <main className="flex flex-1 flex-col gap-2 px-4 pt-4">
        <div className="h-1.5 overflow-hidden rounded-full bg-chip" aria-hidden="true">
          <div className="h-full rounded-full bg-gold" style={{ width: `${e.rooms.length ? (done / e.rooms.length) * 100 : 0}%` }} />
        </div>
        <p className="text-xs text-muted">
          {done} of {e.rooms.length} rooms done · tap a room to add units · drag ⋮⋮ to reorder (the PDF follows this order)
        </p>

        <ul className="flex flex-col gap-2">
          {rooms.map((r) => {
            const status = STATUS[roomStatus(r)]
            const dragging = draggedId === r.id
            return (
              <li
                key={r.id}
                ref={(el) => {
                  if (el) rowRefs.current.set(r.id, el)
                  else rowRefs.current.delete(r.id)
                }}
                className={`flex items-center rounded-lg border bg-surface transition-shadow ${
                  dragging ? 'border-gold shadow-lg' : r.kind === 'custom' ? 'border-gold/60' : 'border-line'
                }`}
              >
                <button
                  aria-label={`Reorder ${r.name}. Drag, or use the up and down arrow keys.`}
                  className="flex h-14 w-10 shrink-0 cursor-grab touch-none items-center justify-center text-lg text-muted active:cursor-grabbing"
                  onPointerDown={(ev) => {
                    ev.preventDefault()
                    ev.currentTarget.setPointerCapture(ev.pointerId)
                    dragId.current = r.id
                    setDraggedId(r.id)
                    const ids = e.rooms.map((x) => x.id)
                    orderRef.current = ids
                    setOrder(ids)
                  }}
                  onPointerMove={onHandleMove}
                  onPointerUp={endDrag}
                  onPointerCancel={endDrag}
                  onKeyDown={(ev) => {
                    if (ev.key !== 'ArrowUp' && ev.key !== 'ArrowDown') return
                    ev.preventDefault()
                    const ids = e.rooms.map((x) => x.id)
                    persistOrder(move(ids, r.id, ids.indexOf(r.id) + (ev.key === 'ArrowUp' ? -1 : 1)))
                  }}
                >
                  ⋮⋮
                </button>
                <Link
                  to={`/estimate/${e.id}/room/${r.id}`}
                  className="flex min-w-0 flex-1 items-center gap-2 py-2.5 pr-3"
                  draggable={false}
                >
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-1.5">
                      <span className="truncate text-[15px] font-medium">{r.name}</span>
                      {r.kind === 'custom' ? <span className="badge-custom">Custom</span> : null}
                    </span>
                    <span className="block text-[11px] text-muted">
                      {r.units.length === 0 ? 'No units yet' : `${r.units.length} unit${r.units.length === 1 ? '' : 's'}`}
                    </span>
                  </span>
                  <span className="flex w-24 shrink-0 flex-col items-end gap-1">
                    <span className="num text-sm font-medium">{r.units.length ? formatNumber(roomTotal(r)) : ''}</span>
                    <span className={status.cls}>{status.label}</span>
                  </span>
                </Link>
              </li>
            )
          })}
        </ul>

        <button className="flex min-h-11 w-full items-center justify-center rounded-lg border border-dashed border-line text-sm" onClick={() => setAdding(true)}>
          + Add custom space
        </button>

        <Footer>
          <TotalBar label="Section A so far (₹)" value={formatINR(sectionA(e.rooms)).replace('₹', '')} />
          <button className="btn-primary" onClick={() => (empties.length ? setWarn(true) : goNext())}>
            Continue to add-ons
          </button>
        </Footer>
      </main>

      {adding ? (
        <SpaceSheet
          mode="add"
          usedNames={e.rooms.map((r) => r.name)}
          onClose={() => setAdding(false)}
          onSubmit={(name, save) => {
            if (save) rememberSpace(name)
            updateEstimate(e.id, (cur) => applySetup(cur, { customSpaces: [...cur.customSpaces, { id: newId(), name }] }))
            setAdding(false)
          }}
        />
      ) : null}

      {warn ? (
        <ConfirmDialog title="Some rooms have no units" confirmLabel="Continue anyway" onCancel={() => setWarn(false)} onConfirm={goNext}>
          <p>
            {empties.length} room{empties.length === 1 ? ' has' : 's have'} no units and will not appear in the PDF:{' '}
            <b className="text-fg">{empties.map((r) => r.name).join(', ')}</b>.
          </p>
        </ConfirmDialog>
      ) : null}
    </div>
  )
}

export default function Rooms() {
  const { id } = useParams()
  return <EstimateShell id={id!}>{(e) => <RoomsInner e={e} />}</EstimateShell>
}
