import { extractPalette, hexToRgb, type RGB } from './color'

export interface LogoOption {
  id: string
  svg: string
  primary: string
  accent: string
  round: boolean
}

const PALETTES: [string, string][] = [
  ['#1F3A5F', '#F2C14E'],
  ['#2E7D6B', '#F4E3B1'],
  ['#7A3B1D', '#D98E3A'],
  ['#111111', '#E8C468'],
  ['#8E3B5A', '#F0C9D6'],
  ['#233D7B', '#F08A4B'],
  ['#3B5249', '#E6B566'],
  ['#5B2A86', '#F2B8D0'],
]

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

export function initials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean)
  if (words.length === 0) return '?'
  if (words.length === 1) return words[0][0].toUpperCase()
  return (words[0][0] + words[1][0]).toUpperCase()
}

function hash(s: string): number {
  let h = 0
  for (const ch of s) h = (h * 31 + ch.codePointAt(0)!) >>> 0
  return h
}

/** Splits a long name into two balanced lines. */
function lines(name: string): string[] {
  const t = name.trim().toUpperCase()
  const w = t.split(/\s+/)
  if (t.length <= 12 || w.length < 2) return [t]
  let best = 1
  let diff = Infinity
  for (let i = 1; i < w.length; i++) {
    const d = Math.abs(w.slice(0, i).join(' ').length - w.slice(i).join(' ').length)
    if (d < diff) {
      diff = d
      best = i
    }
  }
  return [w.slice(0, best).join(' '), w.slice(best).join(' ')]
}

const fontFor = (len: number, max: number) => Math.max(11, Math.min(max, 170 / (len * 0.68)))
const SERIF = "Georgia, 'Times New Roman', serif"

/** Six logo designs for a business name. `variant` shifts the colours so "More designs" gives new ones. */
export function generateLogos(name: string, tagline = '', variant = 0): LogoOption[] {
  const n = name.trim() || 'Your Business'
  const base = hash(n) + variant * 3
  const pal = (i: number) => PALETTES[(base + i) % PALETTES.length]
  const ini = initials(n)
  const ls = lines(n)
  const tag = tagline.trim().toUpperCase()
  const wrap = (inner: string) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200">${inner}</svg>`
  const mono = (shape: 'c' | 's' | 'q', i: number): LogoOption => {
    const [p, a] = pal(i)
    const fs = ini.length === 1 ? 92 : 70
    const shapeEl =
      shape === 'c'
        ? `<circle cx="100" cy="100" r="96" fill="${p}"/><circle cx="100" cy="100" r="86" fill="none" stroke="${a}" stroke-width="3"/>`
        : shape === 's'
          ? `<rect x="6" y="6" width="188" height="188" rx="36" fill="${p}"/>`
          : `<rect x="6" y="6" width="188" height="188" fill="${p}"/><rect x="16" y="16" width="168" height="168" fill="none" stroke="${a}" stroke-width="3"/>`
    return {
      id: `m-${shape}-${i}`,
      primary: p,
      accent: a,
      round: shape === 'c',
      svg: wrap(`${shapeEl}<text x="100" y="${100 + fs * 0.35}" text-anchor="middle" font-family="${SERIF}" font-weight="700" font-size="${fs}" fill="${a}">${esc(ini)}</text>`),
    }
  }
  const word = (i: number, withTag: boolean): LogoOption => {
    const [p, a] = pal(i)
    const longest = Math.max(...ls.map((l) => l.length))
    const fs = fontFor(longest, 34)
    const total = ls.length * fs * 1.15
    const y0 = 100 - total / 2 - (withTag && tag ? 6 : 0) + fs
    const text = ls
      .map((l, k) => `<text x="100" y="${y0 + k * fs * 1.15}" text-anchor="middle" font-family="${SERIF}" font-weight="700" font-size="${fs}" letter-spacing="1.5" fill="${p}">${esc(l)}</text>`)
      .join('')
    const ruleY = y0 + (ls.length - 1) * fs * 1.15 + 14
    const tagEl = withTag && tag ? `<text x="100" y="${ruleY + 20}" text-anchor="middle" font-family="Arial, sans-serif" font-size="12" letter-spacing="4" fill="#666666">${esc(tag.slice(0, 24))}</text>` : ''
    return {
      id: `w-${i}`,
      primary: p,
      accent: a,
      round: false,
      svg: wrap(`${text}<rect x="70" y="${ruleY}" width="60" height="4" fill="${a}"/>${tagEl}`),
    }
  }
  return [mono('c', 0), mono('s', 1), word(2, true), mono('q', 3), word(4, false), mono('c', 5)]
}

export function svgToPng(svg: string, size = 512): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => {
      const c = document.createElement('canvas')
      c.width = c.height = size
      c.getContext('2d')!.drawImage(img, 0, 0, size, size)
      resolve(c.toDataURL('image/png'))
    }
    img.onerror = () => reject(new Error('Could not draw the logo'))
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg)
  })
}

export interface LoadedLogo {
  dataUrl: string
  aspect: number
  primary: RGB
  accent: RGB
}

/** Reads a picked image file, shrinks it to at most 512 px and works out its colours. */
export async function loadLogoFile(file: File): Promise<LoadedLogo> {
  const url = URL.createObjectURL(file)
  try {
    const img = new Image()
    img.src = url
    await img.decode()
    return fromImage(img)
  } finally {
    URL.revokeObjectURL(url)
  }
}

export async function loadLogoDataUrl(dataUrl: string): Promise<LoadedLogo> {
  const img = new Image()
  img.src = dataUrl
  await img.decode()
  return fromImage(img)
}

function fromImage(img: HTMLImageElement): LoadedLogo {
  const s = Math.min(1, 512 / Math.max(img.naturalWidth, img.naturalHeight))
  const w = Math.max(1, Math.round(img.naturalWidth * s))
  const h = Math.max(1, Math.round(img.naturalHeight * s))
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const g = c.getContext('2d', { willReadFrequently: true })!
  g.drawImage(img, 0, 0, w, h)
  const t = Math.min(1, 64 / Math.max(w, h))
  const sc = document.createElement('canvas')
  sc.width = Math.max(1, Math.round(w * t))
  sc.height = Math.max(1, Math.round(h * t))
  const sg = sc.getContext('2d', { willReadFrequently: true })!
  sg.drawImage(c, 0, 0, sc.width, sc.height)
  const { primary, accent } = extractPalette(sg.getImageData(0, 0, sc.width, sc.height).data)
  return { dataUrl: c.toDataURL('image/png'), aspect: w / h, primary, accent }
}

export const optionTheme = (o: LogoOption): { primary: RGB; accent: RGB } => ({ primary: hexToRgb(o.primary), accent: hexToRgb(o.accent) })
