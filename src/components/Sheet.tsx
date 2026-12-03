import { useEffect, type ReactNode } from 'react'

interface Props {
  title: string
  onClose: () => void
  children: ReactNode
}

/** Bottom sheet on phones, centred card on wide screens. Closes on backdrop tap or Escape. */
export function Sheet({ title, onClose, children }: Props) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center bg-black/55 sm:items-center" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
        className="sheet-in safe-bottom max-h-[90%] w-full max-w-[560px] overflow-y-auto rounded-t-2xl border-t-2 border-gold bg-surface px-4 pt-4 sm:rounded-2xl sm:border-2"
      >
        <h2 className="mb-3 text-base font-medium">{title}</h2>
        {children}
      </div>
    </div>
  )
}
