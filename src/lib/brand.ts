import janviLogo from '../assets/logo.png'
import { useProfile } from './profile'

export interface Brand {
  name: string
  tagline?: string
  logoUrl: string
  round: boolean
  aspect: number
}

/** What to show for the logo and name. The original Janvi install uses the bundled logo; everyone else their own. */
export function useBrand(): Brand | undefined {
  const p = useProfile()
  if (!p) return undefined
  if (p.source === 'legacy' || !p.logo) return { name: p.businessName, tagline: p.tagline, logoUrl: janviLogo, round: true, aspect: 1 }
  return { name: p.businessName, tagline: p.tagline, logoUrl: p.logo, round: p.logoRound, aspect: p.logoAspect }
}

export { janviLogo as bundledJanviLogo }
