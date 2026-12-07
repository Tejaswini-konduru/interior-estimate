import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { updateEstimate } from '../db'
import { newId } from '../lib/id'
import {
  applySetup,
  availableSpaces,
  patchForType,
  rememberSpace,
  roomsLost,
  type SetupState,
} from '../lib/spaces'
import type { Estimate, Room } from '../types'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { Footer, StepperRow, SwitchRow } from '../components/Controls'
import { EstimateShell } from '../components/EstimateShell'
import { Header } from '../components/Header'
import { SavedBadge } from '../components/SavedBadge'
import { SpaceSheet } from '../components/SpaceSheet'
import { useStep } from '../hooks/useStep'

interface Pending {
  patch: Partial<SetupState>
  lost: Room[]
}

function SetupInner({ e }: { e: Estimate }) {
  const navigate = useNavigate()
  useStep(e, 2)
  const [pending, setPending] = useState<Pending | null>(null)
  const [sheet, setSheet] = useState<{ mode: 'add' } | { mode: 'rename'; id: string; name: string } | null>(null)
  const [removing, setRemoving] = useState<{ id: string; name: string; units: number } | null>(null)

  const apply = (patch: Partial<SetupState>) => updateEstimate(e.id, (cur) => applySetup(cur, patch))

  /** Apply a setup change, asking first if it would delete rooms that already have units. */
  const change = (patch: Partial<SetupState>) => {
    const lost = roomsLost(e, patch)
    if (lost.length > 0) setPending({ patch, lost })
    else apply(patch)
  }

  const toggle = (key: string, on: boolean) =>
    change({ spaces: on ? [...e.spaces, key] : e.spaces.filter((k) => k !== key) })

  const villa = e.propertyType === 'villa'
  const commercial = e.propertyType === 'commercial'
  const spaces = availableSpaces(e.propertyType)
  const get = (key: string) => spaces.find((s) => s.key === key)!
  const toggleRow = (key: string) => {
    const s = get(key)
    return <SwitchRow key={key} label={s.name} checked={e.spaces.includes(key)} onChange={(on) => toggle(key, on)} />
  }
  const roomNames = e.rooms.map((r) => r.name)
  const unitsIn = (customId: string) => e.rooms.find((r) => r.key === `custom:${customId}`)?.units.length ?? 0

  return (
    <div className="app-frame">
      <Header title="Property setup" back={`/estimate/${e.id}/details`} right={<SavedBadge step={2} />} />
      <main className="flex flex-1 flex-col gap-2 px-4 pt-4">
        <div role="radiogroup" aria-label="Property type" className="grid grid-cols-3 gap-1 rounded-lg bg-chip p-1 text-[15px]">
          {(
            [
              ['apartment', 'Apartment'],
              ['villa', 'Villa'],
              ['commercial', 'Commercial'],
            ] as const
          ).map(([t, label]) => (
            <button
              key={t}
              role="radio"
              aria-checked={e.propertyType === t}
              onClick={() => e.propertyType !== t && change(patchForType(e, t))}
              className={`min-h-11 rounded-md ${e.propertyType === t ? 'bg-ink font-medium text-gold' : 'text-muted'}`}
            >
              {label}
            </button>
          ))}
        </div>

        <h2 className="mt-2 text-xs text-muted">Spaces included</h2>
        {commercial ? (
          <>
            {toggleRow('reception')}
            {toggleRow('md_room')}
            <StepperRow
              label="Cabins"
              hint={(e.cabinCount ?? 0) > 0 ? `Cabin 1${(e.cabinCount ?? 0) > 1 ? ` to ${e.cabinCount}` : ''}` : 'None'}
              value={e.cabinCount ?? 0}
              onChange={(n) => change({ cabinCount: n })}
            />
            {toggleRow('conference')}
            {toggleRow('workstations')}
            {toggleRow('pantry')}
            <StepperRow label="Washrooms" hint="Grouped as one room" value={e.bathroomCount} onChange={(n) => change({ bathroomCount: n })} />
            {toggleRow('pooja')}
            {toggleRow('store')}
            {toggleRow('showroom')}
          </>
        ) : (
          <>
            {toggleRow('living')}
            {toggleRow('kitchen')}
            <StepperRow
              label="Bedrooms"
              hint={e.bedroomCount > 0 ? `Master bedroom${e.bedroomCount > 1 ? `, Bedroom 2${e.bedroomCount > 2 ? ` to ${e.bedroomCount}` : ''}` : ''}` : 'None'}
              value={e.bedroomCount}
              onChange={(n) => change({ bedroomCount: n })}
            />
            <StepperRow
              label="Bathrooms"
              hint="Grouped as one room"
              value={e.bathroomCount}
              onChange={(n) => change({ bathroomCount: n })}
            />
            {toggleRow('pooja')}
            {toggleRow('dining')}
            {toggleRow('utility')}
            {toggleRow('balcony')}
            {villa ? (
              <>
                {toggleRow('staircase')}
                {toggleRow('second_living')}
                {toggleRow('terrace')}
                {toggleRow('car_porch')}
              </>
            ) : null}
          </>
        )}

        <h2 className="mt-2 text-xs text-muted">Custom spaces</h2>
        {e.customSpaces.map((c) => (
          <div key={c.id} className="flex min-h-12 items-center justify-between gap-2 rounded-lg border border-line bg-surface pl-3 pr-1">
            <span className="min-w-0">
              <span className="block truncate text-[15px]">{c.name}</span>
              <span className="badge-custom">Custom</span>
            </span>
            <span className="flex">
              <button className="flex h-11 w-11 items-center justify-center text-muted" aria-label={`Rename ${c.name}`} onClick={() => setSheet({ mode: 'rename', id: c.id, name: c.name })}>
                ✎
              </button>
              <button
                className="flex h-11 w-11 items-center justify-center text-muted"
                aria-label={`Delete ${c.name}`}
                onClick={() => {
                  const units = unitsIn(c.id)
                  if (units > 0) setRemoving({ id: c.id, name: c.name, units })
                  else apply({ customSpaces: e.customSpaces.filter((x) => x.id !== c.id) })
                }}
              >
                🗑
              </button>
            </span>
          </div>
        ))}
        <button className="flex min-h-11 w-full items-center justify-center rounded-lg border border-dashed border-line text-sm" onClick={() => setSheet({ mode: 'add' })}>
          + Add custom space
        </button>

        {e.rooms.length > 0 ? (
          <p className="rounded-lg bg-chip px-3 py-2 text-xs text-muted">
            {e.rooms.length} room{e.rooms.length === 1 ? '' : 's'} will be created: {roomNames.join(', ')}
          </p>
        ) : (
          <p className="rounded-lg bg-chip px-3 py-2 text-xs text-muted">Switch on at least one space to continue.</p>
        )}

        <Footer>
          <button
            className="btn-primary disabled:opacity-50"
            disabled={e.rooms.length === 0}
            onClick={async () => {
              await updateEstimate(e.id, (cur) => ({ ...cur, currentStep: 3, currentRoomId: undefined }))
              navigate(`/estimate/${e.id}/rooms`)
            }}
          >
            Continue to rooms ({e.rooms.length})
          </button>
        </Footer>
      </main>

      {sheet ? (
        <SpaceSheet
          mode={sheet.mode}
          initialName={sheet.mode === 'rename' ? sheet.name : ''}
          usedNames={roomNames}
          onClose={() => setSheet(null)}
          onSubmit={(name, save) => {
            if (save) rememberSpace(name)
            if (sheet.mode === 'add') {
              apply({ customSpaces: [...e.customSpaces, { id: newId(), name }] })
            } else {
              const id = sheet.id
              apply({ customSpaces: e.customSpaces.map((c) => (c.id === id ? { ...c, name } : c)) })
            }
            setSheet(null)
          }}
        />
      ) : null}

      {pending ? (
        <ConfirmDialog
          title="Remove rooms with units?"
          confirmLabel="Remove and continue"
          danger
          onCancel={() => setPending(null)}
          onConfirm={() => {
            apply(pending.patch)
            setPending(null)
          }}
        >
          <p>
            This removes {pending.lost.map((r) => `${r.name} (${r.units.length} unit${r.units.length === 1 ? '' : 's'})`).join(', ')} and the units entered in
            {pending.lost.length === 1 ? ' it' : ' them'}. This cannot be undone.
          </p>
        </ConfirmDialog>
      ) : null}

      {removing ? (
        <ConfirmDialog
          title="Delete this space?"
          confirmLabel="Delete space"
          danger
          onCancel={() => setRemoving(null)}
          onConfirm={() => {
            apply({ customSpaces: e.customSpaces.filter((x) => x.id !== removing.id) })
            setRemoving(null)
          }}
        >
          <p>
            {removing.name} has {removing.units} unit{removing.units === 1 ? '' : 's'} entered. Deleting the space deletes them too.
          </p>
        </ConfirmDialog>
      ) : null}
    </div>
  )
}

export default function Setup() {
  const { id } = useParams()
  return <EstimateShell id={id!}>{(e) => <SetupInner e={e} />}</EstimateShell>
}
