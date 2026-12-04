import { useCallback, useEffect, useRef, useState } from 'react'

/**
 * Text that saves itself shortly after typing stops, and always on leaving the screen.
 * `flush()` saves right now (call it before navigating away on purpose).
 */
export function useAutosaveText(initial: string, save: (text: string) => Promise<void> | void, delay = 400) {
  const [text, setTextState] = useState(initial)
  const latest = useRef(initial)
  const dirty = useRef(false)
  const timer = useRef<number | undefined>(undefined)
  const saveRef = useRef(save)
  useEffect(() => {
    saveRef.current = save
  })

  const flush = useCallback(async () => {
    window.clearTimeout(timer.current)
    if (!dirty.current) return
    dirty.current = false
    await saveRef.current(latest.current)
  }, [])

  const setText = useCallback(
    (next: string) => {
      latest.current = next
      dirty.current = true
      setTextState(next)
      window.clearTimeout(timer.current)
      timer.current = window.setTimeout(() => void flush(), delay)
    },
    [delay, flush],
  )

  // Save anything still pending when the screen closes.
  useEffect(() => {
    return () => {
      window.clearTimeout(timer.current)
      if (dirty.current) void saveRef.current(latest.current)
    }
  }, [])

  return { text, setText, flush }
}
