import { useEffect, useRef, useState } from 'react'
import { useParams } from 'react-router-dom'
import { listEstimates } from '../db'
import { generatePdf, saveOrSharePdf, uniqueBaseName } from '../lib/pdfShare'
import type { Estimate } from '../types'
import { EstimateShell } from '../components/EstimateShell'
import { Header } from '../components/Header'

/** Draws every page of the PDF onto canvases, so it looks the same on iPhone, Android and desktop. */
async function renderPages(bytes: Uint8Array, host: HTMLDivElement, isCancelled: () => boolean): Promise<number> {
  const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs')
  const worker = (await import('pdfjs-dist/legacy/build/pdf.worker.min.mjs?url')).default
  pdfjs.GlobalWorkerOptions.workerSrc = worker
  const pdf = await pdfjs.getDocument({ data: bytes.slice() }).promise
  const cssWidth = host.clientWidth || 360
  const dpr = Math.min(window.devicePixelRatio || 1, 2.5)
  host.replaceChildren()
  for (let i = 1; i <= pdf.numPages; i++) {
    if (isCancelled()) return pdf.numPages
    const page = await pdf.getPage(i)
    const base = page.getViewport({ scale: 1 })
    const viewport = page.getViewport({ scale: (cssWidth / base.width) * dpr })
    const canvas = document.createElement('canvas')
    canvas.width = Math.floor(viewport.width)
    canvas.height = Math.floor(viewport.height)
    canvas.style.width = '100%'
    canvas.setAttribute('role', 'img')
    canvas.setAttribute('aria-label', `Page ${i} of ${pdf.numPages}`)
    canvas.className = 'mb-3 bg-white shadow'
    host.appendChild(canvas)
    await page.render({ canvas, viewport }).promise
  }
  return pdf.numPages
}

function PreviewInner({ e }: { e: Estimate }) {
  const host = useRef<HTMLDivElement>(null)
  const latest = useRef(e)
  const [pages, setPages] = useState<number | null>(null)
  const [error, setError] = useState(false)
  const [note, setNote] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [baseName, setBaseName] = useState(() => uniqueBaseName(e, []))
  const bytes = useRef<Uint8Array<ArrayBuffer> | null>(null)

  useEffect(() => {
    let cancelled = false
    const run = async () => {
      try {
        const all = await listEstimates()
        setBaseName(uniqueBaseName(latest.current, all))
        bytes.current = await generatePdf(latest.current)
        if (cancelled || !host.current) return
        setPages(await renderPages(bytes.current, host.current, () => cancelled))
      } catch {
        if (!cancelled) setError(true)
      }
    }
    run()
    return () => {
      cancelled = true
    }
  }, [])

  const save = async () => {
    setBusy(true)
    setNote(null)
    try {
      const data = bytes.current ?? (await generatePdf(latest.current))
      bytes.current = data
      const r = await saveOrSharePdf(data, `${baseName}.pdf`)
      setNote(r === 'cancelled' ? null : r === 'shared' ? 'PDF shared.' : `Saved ${baseName}.pdf to your downloads.`)
    } catch {
      setNote('Could not save the PDF. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="app-frame">
      <Header title="PDF preview" back={`/estimate/${e.id}/summary`} right={pages ? `${pages} page${pages === 1 ? '' : 's'}` : undefined} />
      <main className="flex flex-1 flex-col px-4 pt-4">
        <p className="mb-2 text-xs text-muted">{baseName}.pdf</p>
        {pages === null && !error ? (
          <p role="status" className="py-10 text-center text-sm text-muted">
            Preparing your PDF…
          </p>
        ) : null}
        {error ? (
          <p role="alert" className="py-10 text-center text-sm text-danger">
            The preview could not be shown. You can still use Save / share PDF.
          </p>
        ) : null}
        <div ref={host} />
        <div className="safe-bottom sticky bottom-0 z-10 -mx-4 mt-auto flex flex-col gap-2 border-t border-line bg-bg px-4 pt-3">
          {note ? (
            <p role="status" className="text-xs text-muted">
              {note}
            </p>
          ) : null}
          <button className="btn-primary" disabled={busy} onClick={save}>
            {busy ? 'Creating PDF…' : 'Save / share PDF'}
          </button>
        </div>
      </main>
    </div>
  )
}

export default function PdfPreview() {
  const { id } = useParams()
  return (
    <EstimateShell id={id!} allowFinal>
      {(e) => <PreviewInner e={e} />}
    </EstimateShell>
  )
}
