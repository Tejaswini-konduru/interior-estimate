import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Header } from '../components/Header'
import { LogoSetup } from '../components/LogoSetup'
import { useBrand } from '../lib/brand'
import { themeFromHex } from '../lib/color'
import { saveProfile, useProfile } from '../lib/profile'
import { getCompany, saveCompany } from '../lib/settings'
import { applySetupFile, buildSetupFile, parseSetupFile } from '../lib/setupFile'

export default function BusinessProfile() {
  const profile = useProfile()
  const brand = useBrand()
  const [changing, setChanging] = useState(false)
  const [name, setName] = useState('')
  const [tagline, setTagline] = useState('')
  const [contact, setContact] = useState({ name: '', phone: '' })
  const [msg, setMsg] = useState('')
  const loaded = useRef(false)
  const importRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!profile || loaded.current) return
    loaded.current = true
    setName(profile.businessName)
    setTagline(profile.tagline ?? '')
    getCompany().then((c) => setContact(c))
  }, [profile])

  if (!profile || !brand) return null
  const legacy = profile.source === 'legacy'

  if (changing) {
    return (
      <div className="app-frame">
        <LogoSetup
          finish="logo"
          initialName={profile.businessName}
          initialTagline={profile.tagline}
          onCancel={() => setChanging(false)}
          onDone={async (r) => {
            await saveProfile({ ...r.profile })
            setName(r.profile.businessName)
            setTagline(r.profile.tagline ?? '')
            setChanging(false)
          }}
        />
      </div>
    )
  }

  const saveText = async () => {
    if (!name.trim()) return
    await saveProfile({ ...profile, businessName: name.trim(), tagline: tagline.trim() || undefined })
    await saveCompany(contact)
    setMsg('Saved')
    setTimeout(() => setMsg(''), 1500)
  }

  const setColour = async (k: 'primary' | 'accent', v: string) => {
    const t = profile.theme
    await saveProfile({ ...profile, theme: themeFromHex(k === 'primary' ? v : t.primary, k === 'accent' ? v : t.accent) })
  }

  const share = async () => {
    const f = await buildSetupFile()
    const file = new File([JSON.stringify(f)], `${f.profile.businessName.replace(/[^\p{L}\p{N} ._-]/gu, '').trim() || 'Business'}_setup.json`, { type: 'application/json' })
    const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean }
    if (nav.canShare?.({ files: [file] })) {
      try {
        await nav.share({ files: [file] })
        return
      } catch {
        return
      }
    }
    const url = URL.createObjectURL(file)
    const a = document.createElement('a')
    a.href = url
    a.download = file.name
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="app-frame">
      <Header title="Business profile" back="/" right={msg} />
      <main className="flex flex-1 flex-col gap-3 px-4 pb-8 pt-4">
        <section className="flex items-center gap-3 rounded-lg border border-line bg-surface p-3">
          <img src={brand.logoUrl} alt="Logo" className={`h-16 w-16 bg-white object-contain ${brand.round ? 'rounded-full' : 'rounded-xl'}`} />
          <div className="min-w-0 flex-1">
            <p className="truncate font-medium">{profile.businessName}</p>
            <button className="text-sm text-fg underline" onClick={() => setChanging(true)} disabled={legacy && false}>
              Change logo
            </button>
          </div>
        </section>

        <label>
          <span className="mb-1 block text-xs text-muted">Business name (footer of every PDF page)</span>
          <input className="field" value={name} onChange={(e) => setName(e.target.value)} onBlur={saveText} autoComplete="off" />
        </label>
        <label>
          <span className="mb-1 block text-xs text-muted">Tagline (optional)</span>
          <input className="field" value={tagline} onChange={(e) => setTagline(e.target.value)} onBlur={saveText} autoComplete="off" />
        </label>
        <div className="flex gap-3">
          <label className="min-w-0 flex-1">
            <span className="mb-1 block text-xs text-muted">Contact name</span>
            <input className="field" value={contact.name} onChange={(e) => setContact({ ...contact, name: e.target.value })} onBlur={saveText} autoComplete="off" />
          </label>
          <label className="min-w-0 flex-1">
            <span className="mb-1 block text-xs text-muted">Phone</span>
            <input className="field" type="tel" inputMode="tel" value={contact.phone} onChange={(e) => setContact({ ...contact, phone: e.target.value })} onBlur={saveText} autoComplete="off" />
          </label>
        </div>

        {!legacy ? (
          <section className="rounded-lg border border-line bg-surface p-3">
            <p className="mb-2 text-xs text-muted">App and PDF colours</p>
            <div className="flex gap-6">
              {(
                [
                  ['primary', 'Main'],
                  ['accent', 'Accent'],
                ] as const
              ).map(([k, label]) => (
                <label key={k} className="flex flex-col items-center gap-1 text-[11px] text-muted">
                  <input type="color" aria-label={`${label} colour`} value={profile.theme[k]} onChange={(e) => setColour(k, e.target.value.toUpperCase())} className="h-11 w-11 rounded-lg border border-line bg-transparent p-0" />
                  {label}
                </label>
              ))}
            </div>
          </section>
        ) : null}

        <Link to="/settings/scope" className="btn-outline justify-between">
          Standard scope of work <span aria-hidden>›</span>
        </Link>
        <Link to="/settings/addons" className="btn-outline justify-between">
          Default add-ons &amp; prices <span aria-hidden>›</span>
        </Link>

        <section className="rounded-lg border border-line bg-surface p-3">
          <p className="font-medium">Setup file</p>
          <p className="mb-2 mt-0.5 text-[11px] text-muted">
            One file with your logo, colours, contact, scope text and add-ons. Import it on another phone to set that phone up. Saved estimates are never included or changed.
          </p>
          <div className="grid grid-cols-2 gap-2">
            <button className="btn-outline !min-h-10 text-[13px]" onClick={share}>
              Share setup file
            </button>
            <button className="btn-outline !min-h-10 text-[13px]" onClick={() => importRef.current?.click()}>
              Import setup file
            </button>
          </div>
          <input
            ref={importRef}
            type="file"
            className="hidden"
            aria-label="Choose setup file"
            onChange={async (e) => {
              const f = e.target.files?.[0]
              if (!f) return
              const r = parseSetupFile(await f.text())
              if (!r.ok) return setMsg(r.error)
              if (!confirm('Replace this phone\'s logo, colours, contact, scope text and add-on list with the ones in this file? Saved estimates are not changed.')) return
              await applySetupFile(r.file)
              loaded.current = false
              setMsg('Setup imported')
            }}
          />
        </section>
      </main>
    </div>
  )
}
