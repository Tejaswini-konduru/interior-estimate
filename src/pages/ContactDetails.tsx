import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getCompany, saveCompany, type Company } from '../lib/settings'
import { Header } from '../components/Header'

function Inner({ initial }: { initial: Company }) {
  const navigate = useNavigate()
  const [name, setName] = useState(initial.name)
  const [phone, setPhone] = useState(initial.phone)
  const [tried, setTried] = useState(false)
  const bad = !name.trim()

  return (
    <div className="app-frame">
      <Header title="Contact details" back="/settings" />
      <main className="flex flex-1 flex-col gap-4 px-4 pt-4">
        <p className="text-xs text-muted">Printed under the logo on every page of the PDF.</p>
        <label>
          <span className="mb-1 block text-xs text-muted">Contact name</span>
          <input
            className={`field ${tried && bad ? 'border-danger' : ''}`}
            value={name}
            maxLength={60}
            autoComplete="off"
            onChange={(ev) => setName(ev.target.value)}
          />
        </label>
        <label>
          <span className="mb-1 block text-xs text-muted">Phone number</span>
          <input
            className="field"
            type="tel"
            inputMode="tel"
            value={phone}
            maxLength={30}
            autoComplete="off"
            onChange={(ev) => setPhone(ev.target.value)}
          />
        </label>
        <div className="rounded-lg bg-chip px-3 py-2.5 text-xs leading-relaxed">
          <p className="mb-1 text-muted">How it prints</p>
          {name.trim() ? (
            <p>
              <b>Contact:</b> {name.trim()}
            </p>
          ) : null}
          {phone.trim() ? (
            <p>
              <b>Phone:</b> {phone.trim()}
            </p>
          ) : null}
        </div>
        {tried && bad ? (
          <p role="alert" className="text-xs text-danger">
            Enter a contact name.
          </p>
        ) : null}
        <div className="safe-bottom sticky bottom-0 z-10 -mx-4 mt-auto border-t border-line bg-bg px-4 pt-3">
          <button
            className="btn-primary"
            onClick={async () => {
              setTried(true)
              if (bad) return
              await saveCompany({ name, phone })
              navigate('/settings')
            }}
          >
            Save
          </button>
        </div>
      </main>
    </div>
  )
}

export default function ContactDetails() {
  const initial = useLiveQuery(async () => ({ c: await getCompany() }), [])
  return initial ? <Inner initial={initial.c} /> : null
}
