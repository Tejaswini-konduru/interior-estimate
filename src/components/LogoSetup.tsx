import { useMemo, useRef, useState } from 'react'
import { hexToRgb, rgbToHex, themeFromHex, type Theme } from '../lib/color'
import { generateLogos, loadLogoFile, svgToPng, type LogoOption } from '../lib/logo'
import { profileFromLogo, type Profile } from '../lib/profile'

type Step = 'choose' | 'upload' | 'create' | 'approve'

interface Picked {
  source: 'upload' | 'generated'
  logo: string
  aspect: number
  round: boolean
  primary: string
  accent: string
}

export interface SetupResult {
  profile: Profile
  contactName: string
  phone: string
}

const svgUrl = (svg: string) => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg)

function ThemePreview({ theme, logo, name }: { theme: Theme; logo: string; name: string }) {
  return (
    <div className="overflow-hidden rounded-lg border border-line bg-white text-neutral-900">
      <div className="flex items-center gap-2 px-3 py-2 text-sm font-medium" style={{ background: theme.primary, color: theme.accent, borderBottom: `2px solid ${theme.rule}` }}>
        <img src={logo} alt="" className="h-7 w-7 rounded bg-white object-contain p-0.5" />
        <span className="truncate">{name || 'Your business'}</span>
      </div>
      <div className="flex items-center justify-between px-3 pt-2.5 text-xs">
        <span>Total</span>
        <b style={{ color: theme.brand }} className="text-base">₹12,40,000</b>
      </div>
      <div className="p-3">
        <div className="rounded-md py-2 text-center text-sm font-medium" style={{ background: theme.accent, color: theme.onAccent }}>
          Continue
        </div>
      </div>
    </div>
  )
}

/** First-time setup (and "change logo" later): upload a logo or create one, check the colours, approve. */
export function LogoSetup({
  initialName = '',
  initialTagline = '',
  finish,
  allowSetupFile,
  onSetupFile,
  onCancel,
  onDone,
}: {
  initialName?: string
  initialTagline?: string
  /** 'full' also asks for contact name and phone; 'logo' just returns the profile. */
  finish: 'full' | 'logo'
  allowSetupFile?: boolean
  onSetupFile?: (file: File) => void
  onCancel?: () => void
  onDone: (r: SetupResult) => void | Promise<void>
}) {
  const [step, setStep] = useState<Step>('choose')
  const [name, setName] = useState(initialName)
  const [tagline, setTagline] = useState(initialTagline)
  const [picked, setPicked] = useState<Picked | null>(null)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [variant, setVariant] = useState(0)
  const [sel, setSel] = useState(0)
  const [contactName, setContactName] = useState('')
  const [phone, setPhone] = useState('')
  const [tried, setTried] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)
  const setupRef = useRef<HTMLInputElement>(null)

  const options: LogoOption[] = useMemo(() => generateLogos(name, tagline, variant), [name, tagline, variant])
  const theme = picked ? themeFromHex(picked.primary, picked.accent) : null

  const back = () => {
    setErr('')
    if (step === 'choose') onCancel?.()
    else if (step === 'approve') setStep(picked?.source === 'generated' ? 'create' : 'upload')
    else setStep('choose')
  }

  const onFile = async (f: File | undefined) => {
    if (!f) return
    setBusy(true)
    setErr('')
    try {
      const l = await loadLogoFile(f)
      setPicked({ source: 'upload', logo: l.dataUrl, aspect: l.aspect, round: false, primary: rgbToHex(l.primary), accent: rgbToHex(l.accent) })
      setStep('upload')
    } catch {
      setErr('Could not read that image. Please choose a PNG or JPG file.')
    } finally {
      setBusy(false)
    }
  }

  const useGenerated = async () => {
    if (!name.trim()) {
      setTried(true)
      return
    }
    setBusy(true)
    try {
      const o = options[sel]
      setPicked({ source: 'generated', logo: await svgToPng(o.svg), aspect: 1, round: o.round, primary: o.primary, accent: o.accent })
      setStep('approve')
    } catch {
      setErr('Could not create the logo. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  const finishNow = async () => {
    setTried(true)
    if (!picked || !name.trim()) return
    if (finish === 'full' && !contactName.trim()) return
    const profile = profileFromLogo({
      source: picked.source,
      businessName: name,
      tagline,
      logo: picked.logo,
      aspect: picked.aspect,
      round: picked.round,
      primary: hexToRgb(picked.primary),
      accent: hexToRgb(picked.accent),
    })
    // keep the colours the owner chose exactly (profileFromLogo only adjusts for readability)
    profile.theme = themeFromHex(picked.primary, picked.accent)
    setBusy(true)
    await onDone({ profile, contactName: contactName.trim(), phone: phone.trim() })
    setBusy(false)
  }

  const bad = (v: string) => (tried && !v.trim() ? 'border-danger' : '')
  const optBtn = 'flex w-full items-center gap-3 rounded-xl border border-line bg-surface p-4 text-left active:bg-chip'

  return (
    <div className="flex flex-1 flex-col gap-3 px-4 pb-6 pt-5">
      {step !== 'choose' || onCancel ? (
        <button onClick={back} className="self-start text-sm text-muted">
          ← Back
        </button>
      ) : null}

      {step === 'choose' ? (
        <>
          <h1 className="text-2xl font-bold leading-tight">{finish === 'full' ? 'Set up your business' : 'Change logo'}</h1>
          <p className="text-sm text-muted">Your logo and colours appear on every estimate you send. Takes about a minute.</p>
          <button className={optBtn} onClick={() => fileRef.current?.click()}>
            <span className="text-2xl">🖼</span>
            <span>
              <b className="block">I have a logo</b>
              <span className="text-xs text-muted">Upload it. The app picks your colours from it.</span>
            </span>
          </button>
          <button className={optBtn} onClick={() => setStep('create')}>
            <span className="text-2xl">✨</span>
            <span>
              <b className="block">Create a logo for me</b>
              <span className="text-xs text-muted">Enter your name and choose from a few designs.</span>
            </span>
          </button>
          {allowSetupFile ? (
            <button className={optBtn} onClick={() => setupRef.current?.click()}>
              <span className="text-2xl">📥</span>
              <span>
                <b className="block">I have a setup file</b>
                <span className="text-xs text-muted">Sent to you by someone who set this up for you.</span>
              </span>
            </button>
          ) : null}
          {err ? <p role="alert" className="text-xs text-danger">{err}</p> : null}
          <input ref={fileRef} type="file" accept="image/*" className="hidden" aria-label="Choose logo file" onChange={(e) => onFile(e.target.files?.[0])} />
          <input ref={setupRef} type="file" className="hidden" aria-label="Choose setup file" onChange={(e) => e.target.files?.[0] && onSetupFile?.(e.target.files[0])} />
          {busy ? <p className="text-xs text-muted">Reading your logo…</p> : null}
        </>
      ) : null}

      {step === 'upload' && picked && theme ? (
        <>
          <h1 className="text-xl font-bold">Your logo</h1>
          <div className="flex justify-center">
            <img src={picked.logo} alt="Your logo" className="h-28 max-w-full rounded-lg border border-line bg-white object-contain p-1" />
          </div>
          <button className="btn-outline !min-h-10 text-[13px]" onClick={() => fileRef.current?.click()}>
            Choose a different file
          </button>
          <input ref={fileRef} type="file" accept="image/*" className="hidden" aria-label="Choose logo file" onChange={(e) => onFile(e.target.files?.[0])} />
          <label>
            <span className="mb-1 block text-xs text-muted">Business name *</span>
            <input className={`field ${bad(name)}`} value={name} onChange={(e) => setName(e.target.value)} autoComplete="off" />
          </label>
          <p className="text-xs text-muted">Colours found in your logo. Tap one to change it.</p>
          <div className="flex gap-6">
            {(
              [
                ['primary', 'Main'],
                ['accent', 'Accent'],
              ] as const
            ).map(([k, label]) => (
              <label key={k} className="flex flex-col items-center gap-1 text-[11px] text-muted">
                <input
                  type="color"
                  aria-label={`${label} colour`}
                  value={picked[k]}
                  onChange={(e) => setPicked({ ...picked, [k]: e.target.value.toUpperCase() })}
                  className="h-12 w-12 cursor-pointer rounded-lg border border-line bg-transparent p-0"
                />
                {label}
              </label>
            ))}
          </div>
          <ThemePreview theme={theme} logo={picked.logo} name={name} />
          <button
            className="btn-primary"
            onClick={() => {
              setTried(true)
              if (name.trim()) setStep('approve')
            }}
          >
            Looks good
          </button>
        </>
      ) : null}

      {step === 'create' ? (
        <>
          <h1 className="text-xl font-bold">Create your logo</h1>
          <label>
            <span className="mb-1 block text-xs text-muted">Business name *</span>
            <input className={`field ${bad(name)}`} value={name} maxLength={40} onChange={(e) => setName(e.target.value)} autoComplete="off" />
          </label>
          <label>
            <span className="mb-1 block text-xs text-muted">Tagline (optional)</span>
            <input className="field" value={tagline} maxLength={30} onChange={(e) => setTagline(e.target.value)} placeholder="e.g. Interiors" autoComplete="off" />
          </label>
          <p className="text-xs text-muted">Tap the design you like</p>
          <div className="grid grid-cols-3 gap-2">
            {options.map((o, i) => (
              <button
                key={o.id + variant}
                aria-label={`Logo design ${i + 1}`}
                aria-pressed={sel === i}
                onClick={() => setSel(i)}
                className={`relative rounded-xl border bg-white p-2 ${sel === i ? 'border-2 border-gold' : 'border-line'}`}
              >
                <img src={svgUrl(o.svg)} alt="" className="aspect-square w-full" />
                {sel === i ? <span className="absolute right-1.5 top-0.5 font-bold text-neutral-900">✓</span> : null}
              </button>
            ))}
          </div>
          <button className="btn-outline !min-h-10 text-[13px]" onClick={() => setVariant(variant + 1)}>
            ↻ More designs
          </button>
          <button className="btn-primary" disabled={busy} onClick={useGenerated}>
            Use this logo
          </button>
          {err ? <p role="alert" className="text-xs text-danger">{err}</p> : null}
          <p className="text-center text-[11px] text-muted">You can replace it with your own logo any time.</p>
        </>
      ) : null}

      {step === 'approve' && picked && theme ? (
        <>
          <h1 className="text-xl font-bold">{finish === 'full' ? 'Check your branded app' : 'Check your logo'}</h1>
          <ThemePreview theme={theme} logo={picked.logo} name={name} />
          <div className="rounded-lg border border-line bg-white p-3 text-neutral-900">
            <p className="mb-1.5 text-[11px] text-neutral-500">PDF header</p>
            <div className="flex items-center gap-3">
              <img src={picked.logo} alt="" className="h-12 max-w-[96px] object-contain" />
              <div className="text-[11px] leading-snug">
                <p><b>Contact:</b> {contactName || 'Your name'}</p>
                <p><b>Phone:</b> {phone || 'Your phone'}</p>
              </div>
            </div>
            <div className="my-2 h-0.5" style={{ background: theme.rule }} />
            <p className="text-xs font-bold">Project estimation</p>
            <div className="mt-1 px-2 py-1 text-[10px]" style={{ background: theme.tint }}>Grand Total · 12,40,000/-</div>
            <p className="mt-2 text-[10px] text-neutral-500">{name}</p>
          </div>
          {finish === 'full' ? (
            <>
              <label>
                <span className="mb-1 block text-xs text-muted">Your name (printed as contact) *</span>
                <input className={`field ${bad(contactName)}`} value={contactName} onChange={(e) => setContactName(e.target.value)} autoComplete="off" />
              </label>
              <label>
                <span className="mb-1 block text-xs text-muted">Phone</span>
                <input className="field" type="tel" inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)} autoComplete="off" />
              </label>
            </>
          ) : null}
          <button className="btn-primary" disabled={busy} onClick={finishNow}>
            {finish === 'full' ? `Start using ${name.trim() || 'the app'}` : 'Save logo'}
          </button>
        </>
      ) : null}
    </div>
  )
}
