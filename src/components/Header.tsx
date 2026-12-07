import type { ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { useBrand } from '../lib/brand'

interface Props {
  title: string
  /** Show a back arrow. A string is a route; true goes back in history. */
  back?: string | boolean
  right?: ReactNode
  /** Small logo at the left (Home). */
  showLogo?: boolean
}

/** Black header, gold title, 2px red line underneath. */
export function Header({ title, back, right, showLogo }: Props) {
  const navigate = useNavigate()
  const brand = useBrand()
  const goBack = () => (typeof back === 'string' ? navigate(back) : navigate(-1))
  return (
    <header className="safe-top sticky top-0 z-20 border-b-2 border-rule bg-ink text-gold">
      <div className="flex h-14 items-center gap-3 px-4">
        {back ? (
          <button onClick={goBack} aria-label="Back" className="-ml-2 flex h-11 w-11 items-center justify-center text-xl">
            ←
          </button>
        ) : null}
        {showLogo && brand ? <img src={brand.logoUrl} alt="" className={`h-9 w-9 bg-white object-contain ${brand.round ? 'rounded-full' : 'rounded-lg p-0.5'}`} /> : null}
        <h1 className="flex-1 truncate text-[15px] font-medium">{title}</h1>
        {right ? <div className="text-xs text-white">{right}</div> : null}
      </div>
    </header>
  )
}
