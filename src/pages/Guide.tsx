import { useState } from 'react'
import { Header } from '../components/Header'
import { GUIDE, type Block } from '../data/guide'

const TITLE_ONLY = /^[A-Z0-9][A-Z0-9 &'()/:.,+-]+$/

function Blocks({ blocks }: { blocks: Block[] }) {
  return (
    <div className="flex flex-col gap-2.5 pb-2 text-[15px] leading-relaxed">
      {blocks.map((b, i) => {
        if ('p' in b) {
          const heading = TITLE_ONLY.test(b.p) || /^(STEP \d|[A-Z ]+:)/.test(b.p)
          return heading ? (
            <h3 key={i} className="mt-2 text-sm font-bold">{b.p}</h3>
          ) : (
            <p key={i}>{b.p}</p>
          )
        }
        if ('ol' in b) return <ol key={i} className="list-decimal space-y-1.5 pl-5">{b.ol.map((x, k) => <li key={k}>{x}</li>)}</ol>
        if ('ul' in b) return <ul key={i} className="list-disc space-y-1.5 pl-5">{b.ul.map((x, k) => <li key={k}>{x}</li>)}</ul>
        return <p key={i} className="rounded-lg border border-gold bg-chip px-3 py-2 text-sm">💡 {b.tip}</p>
      })}
    </div>
  )
}

/** Plain-words guide for every screen and option. Works offline. */
export default function Guide() {
  const [open, setOpen] = useState<string | null>(null)
  return (
    <div className="app-frame">
      <Header title="User guide" back="/" />
      <main className="flex flex-1 flex-col gap-2 px-4 pb-10 pt-4">
        <p className="text-sm text-muted">Tap a heading to open it. Read only what you need.</p>
        {GUIDE.map((s, n) => (
          <section key={s.id} id={s.id} className="rounded-lg border border-line bg-surface">
            <button
              aria-expanded={open === s.id}
              onClick={() => setOpen(open === s.id ? null : s.id)}
              className="flex min-h-14 w-full items-center justify-between gap-3 px-3 py-3 text-left"
            >
              <span className="text-[15px] font-medium"><span className="mr-2 text-muted">{n + 1}.</span>{s.title}</span>
              <span aria-hidden className="text-muted">{open === s.id ? '−' : '+'}</span>
            </button>
            {open === s.id ? <div className="border-t border-line px-3 pt-3"><Blocks blocks={s.blocks} /></div> : null}
          </section>
        ))}
      </main>
    </div>
  )
}
