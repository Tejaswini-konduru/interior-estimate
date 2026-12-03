import { useState } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router-dom'
import { updateEstimate } from '../db'
import { roomTotal, unitPrice } from '../lib/calc'
import { formatINR, formatNumber } from '../lib/format'
import { suggestionsFor, unitSummary } from '../lib/unitForm'
import type { Estimate, PricingMode, Room, Unit } from '../types'
import { Footer, TotalBar } from '../components/Controls'
import { EstimateShell } from '../components/EstimateShell'
import { Header } from '../components/Header'
import { SavedBadge } from '../components/SavedBadge'
import { UnitSheet } from '../components/UnitSheet'
import { useStep } from '../hooks/useStep'

type SheetState = { kind: 'add'; preset?: { name: string; mode: PricingMode } } | { kind: 'edit'; unit: Unit } | null

function RoomInner({ e, room }: { e: Estimate; room: Room }) {
  const navigate = useNavigate()
  useStep(e, 3, room.id)
  const [sheet, setSheet] = useState<SheetState>(null)

  /** Change this room's units. Any change reopens the room (it is "Done" only after you tap Done again). */
  const editRoom = (fn: (units: Unit[]) => Unit[], extra: (cur: Estimate) => Partial<Estimate> = () => ({})) =>
    updateEstimate(e.id, (cur) => ({
      ...cur,
      ...extra(cur),
      rooms: cur.rooms.map((r) => (r.id === room.id ? { ...r, units: fn(r.units), done: false } : r)),
    }))

  const saveUnit = async (u: Unit, another: boolean) => {
    await editRoom(
      (units) => (units.some((x) => x.id === u.id) ? units.map((x) => (x.id === u.id ? u : x)) : [...units, u]),
      // Remember the last per-sft rate so the next unit starts with it.
      (cur) => (u.mode === 'per_sft' && u.rate ? { lastRate: u.rate } : { lastRate: cur.lastRate }),
    )
    if (!another) setSheet(null)
  }

  const used = new Set(room.units.map((u) => u.name.toLowerCase()))
  const suggestions = suggestionsFor(room).filter((s) => !used.has(s.name.toLowerCase()))
  const empty = room.units.length === 0

  return (
    <div className="app-frame">
      <Header title={room.name} back={`/estimate/${e.id}/rooms`} right={<SavedBadge />} />
      <main className="flex flex-1 flex-col gap-2 px-4 pt-4">
        {empty ? (
          <div className="flex flex-col items-center gap-1 rounded-lg border border-dashed border-line px-4 py-6 text-center">
            <p className="text-[15px] font-medium">No units yet</p>
            <p className="text-sm text-muted">
              {suggestions.length ? 'Tap a suggestion or add your own' : 'Add the first unit for this space'}
            </p>
          </div>
        ) : (
          <ul className="flex flex-col gap-2">
            {room.units.map((u) => (
              <li key={u.id}>
                <button
                  onClick={() => setSheet({ kind: 'edit', unit: u })}
                  className="flex w-full items-center gap-3 rounded-lg border border-line bg-surface px-3 py-2.5 text-left"
                  aria-label={`Edit ${u.name}`}
                >
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[15px]">{u.name}</span>
                    <span className="block truncate text-[11px] text-muted">{unitSummary(u)}</span>
                    {u.note ? <span className="block truncate text-[11px] text-muted">{u.note}</span> : null}
                  </span>
                  <span className="num w-24 shrink-0 text-right text-sm font-medium">{formatNumber(unitPrice(u))}</span>
                </button>
              </li>
            ))}
          </ul>
        )}

        {suggestions.length > 0 ? (
          <section>
            <h2 className="mb-1.5 mt-1 text-xs text-muted">{empty ? `Suggested units for ${room.name.toLowerCase()}` : 'Quick add'}</h2>
            <div className="flex flex-wrap gap-2">
              {suggestions.map((s) => (
                <button
                  key={s.name}
                  className="min-h-10 rounded-lg border border-line bg-surface px-3 text-sm"
                  onClick={() => setSheet({ kind: 'add', preset: s })}
                >
                  <span className="text-brand">+</span> {s.name}
                </button>
              ))}
            </div>
          </section>
        ) : null}

        <button className="flex min-h-11 w-full items-center justify-center rounded-lg border border-dashed border-line text-sm" onClick={() => setSheet({ kind: 'add' })}>
          + {empty ? 'Add custom unit' : 'Add another unit'}
        </button>

        <Footer>
          <TotalBar label="Room total (₹)" value={formatINR(roomTotal(room)).replace('₹', '')} />
          <button
            className="btn-primary disabled:opacity-50"
            disabled={empty}
            onClick={async () => {
              await updateEstimate(e.id, (cur) => ({
                ...cur,
                currentRoomId: undefined,
                rooms: cur.rooms.map((r) => (r.id === room.id ? { ...r, done: true } : r)),
              }))
              navigate(`/estimate/${e.id}/rooms`)
            }}
          >
            Done with this room
          </button>
        </Footer>
      </main>

      {sheet ? (
        <UnitSheet
          // A fresh form each time the sheet opens for a different unit or quick pick.
          key={sheet.kind === 'edit' ? sheet.unit.id : (sheet.preset?.name ?? 'new')}
          room={room}
          unit={sheet.kind === 'edit' ? sheet.unit : undefined}
          preset={sheet.kind === 'add' ? sheet.preset : undefined}
          lastRate={e.lastRate}
          onSave={saveUnit}
          onDelete={
            sheet.kind === 'edit'
              ? async () => {
                  const id = sheet.unit.id
                  await editRoom((units) => units.filter((x) => x.id !== id))
                  setSheet(null)
                }
              : undefined
          }
          onClose={() => setSheet(null)}
        />
      ) : null}
    </div>
  )
}

export default function RoomUnits() {
  const { id, roomId } = useParams()
  return (
    <EstimateShell id={id!}>
      {(e) => {
        const room = e.rooms.find((r) => r.id === roomId)
        return room ? <RoomInner key={room.id} e={e} room={room} /> : <Navigate to={`/estimate/${e.id}/rooms`} replace />
      }}
    </EstimateShell>
  )
}
