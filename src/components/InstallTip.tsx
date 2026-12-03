import { useEffect, useState } from 'react'

const KEY = 'janvi.installTipDismissed'

interface InstallPrompt extends Event {
  prompt: () => Promise<void>
}

function isStandalone(): boolean {
  const nav = navigator as Navigator & { standalone?: boolean }
  return nav.standalone === true || window.matchMedia('(display-mode: standalone)').matches
}

function isIos(): boolean {
  const ua = navigator.userAgent
  return /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)
}

function dismissed(): boolean {
  try {
    return localStorage.getItem(KEY) === '1'
  } catch {
    return false
  }
}

/** Shows how to install the app: the Share menu on iPhone, an Install button where the browser offers one. */
export function InstallTip() {
  const [hidden, setHidden] = useState(() => dismissed() || isStandalone())
  const [prompt, setPrompt] = useState<InstallPrompt | null>(null)

  useEffect(() => {
    const onPrompt = (ev: Event) => {
      ev.preventDefault()
      setPrompt(ev as InstallPrompt)
    }
    window.addEventListener('beforeinstallprompt', onPrompt)
    return () => window.removeEventListener('beforeinstallprompt', onPrompt)
  }, [])

  const ios = isIos()
  if (hidden || (!ios && !prompt)) return null

  const close = () => {
    try {
      localStorage.setItem(KEY, '1')
    } catch {
      // storage unavailable: just hide for now
    }
    setHidden(true)
  }

  return (
    <section aria-label="Install the app" className="mt-3 rounded-lg border border-line bg-chip p-3 text-sm">
      <div className="flex items-start justify-between gap-2">
        <p className="font-medium">Install this app</p>
        <button aria-label="Dismiss" className="-mr-1 -mt-1 flex h-8 w-8 items-center justify-center text-muted" onClick={close}>
          ✕
        </button>
      </div>
      {ios ? (
        <p className="mt-1 text-xs text-muted">
          Tap the Share button in Safari, then <b className="text-fg">Add to Home Screen</b>. It then opens like a normal app and works without internet.
        </p>
      ) : (
        <>
          <p className="mt-1 text-xs text-muted">Add it to your device to open it like a normal app. It works without internet.</p>
          <button
            className="btn-outline mt-2 !min-h-10"
            onClick={async () => {
              await prompt?.prompt()
              setPrompt(null)
            }}
          >
            Install app
          </button>
        </>
      )}
    </section>
  )
}
