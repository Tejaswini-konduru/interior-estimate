import { Link } from 'react-router-dom'
import { Header } from '../components/Header'
import { useBrand } from '../lib/brand'

function Row({ to, title, hint }: { to: string; title: string; hint: string }) {
  return (
    <Link to={to} className="flex items-center justify-between gap-3 rounded-lg border border-line bg-surface px-3 py-3.5">
      <span className="min-w-0">
        <span className="block text-[15px] font-medium">{title}</span>
        <span className="block text-[11px] text-muted">{hint}</span>
      </span>
      <span aria-hidden className="text-muted">›</span>
    </Link>
  )
}

/** Everything that is set once and rarely changed. */
export default function Settings() {
  const brand = useBrand()
  return (
    <div className="app-frame">
      <Header title="Settings" back="/" />
      <main className="flex flex-1 flex-col gap-3 px-4 pb-8 pt-4">
        {brand ? (
          <div className="flex items-center gap-3 rounded-lg border border-gold bg-surface p-3">
            <img src={brand.logoUrl} alt="" className={`h-14 w-14 bg-white object-contain ${brand.round ? 'rounded-full' : 'rounded-xl'}`} />
            <div className="min-w-0">
              <p className="truncate font-medium">{brand.name}</p>
              {brand.tagline ? <p className="truncate text-xs text-muted">{brand.tagline}</p> : null}
            </div>
          </div>
        ) : null}
        <h2 className="mt-1 text-xs font-medium text-muted">Your business</h2>
        <Row to="/settings/profile" title="Business profile, logo & colours" hint="Logo, business name, colours, setup file" />
        <Row to="/settings/contact" title="Contact details" hint="Name and phone printed under the logo on every PDF page" />
        <h2 className="mt-2 text-xs font-medium text-muted">What new estimates start with</h2>
        <Row to="/settings/scope" title="Standard scope of work" hint="Standard text for new estimates. Each project's own copy is edited on its Summary screen before the PDF." />
        <Row to="/settings/addons" title="Default add-ons & prices" hint="The additional works every new estimate starts with" />
        <h2 className="mt-2 text-xs font-medium text-muted">Help</h2>
        <Row to="/guide" title="User guide" hint="How to use every part of the app, in simple words" />
        <p className="mt-2 text-center text-[11px] text-muted">Estimates you already made keep their own copy, so old quotes never change.</p>
      </main>
    </div>
  )
}
