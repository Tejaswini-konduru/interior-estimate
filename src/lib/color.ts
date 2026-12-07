export type RGB = [number, number, number]

export const hexToRgb = (hex: string): RGB => {
  const h = hex.replace('#', '')
  const f = h.length === 3 ? h.split('').map((c) => c + c).join('') : h
  return [parseInt(f.slice(0, 2), 16), parseInt(f.slice(2, 4), 16), parseInt(f.slice(4, 6), 16)]
}
export const rgbToHex = ([r, g, b]: RGB) =>
  '#' + [r, g, b].map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('').toUpperCase()

export function luminance([r, g, b]: RGB): number {
  const f = (v: number) => {
    const c = v / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  }
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b)
}

export function contrast(a: RGB, b: RGB): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}

const mix = (a: RGB, b: RGB, t: number): RGB => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]
const WHITE: RGB = [255, 255, 255]
const BLACK: RGB = [0, 0, 0]

function saturation([r, g, b]: RGB): number {
  const mx = Math.max(r, g, b)
  const mn = Math.min(r, g, b)
  return mx === 0 ? 0 : (mx - mn) / mx
}

const dist = (a: RGB, b: RGB) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])

/**
 * Picks the two main brand colours from an image's pixels (RGBA bytes).
 * Ignores transparent, near-white and near-black-grey background pixels; favours common, saturated colours.
 */
export function extractPalette(data: Uint8ClampedArray | number[]): { primary: RGB; accent: RGB } {
  const buckets = new Map<number, { n: number; r: number; g: number; b: number }>()
  for (let i = 0; i + 3 < data.length; i += 4) {
    const a = data[i + 3]
    if (a < 128) continue
    const rgb: RGB = [data[i], data[i + 1], data[i + 2]]
    const lum = luminance(rgb)
    if (lum > 0.88 && saturation(rgb) < 0.12) continue // paper white
    const key = ((rgb[0] >> 4) << 8) | ((rgb[1] >> 4) << 4) | (rgb[2] >> 4)
    const b = buckets.get(key) ?? { n: 0, r: 0, g: 0, b: 0 }
    b.n++
    b.r += rgb[0]
    b.g += rgb[1]
    b.b += rgb[2]
    buckets.set(key, b)
  }
  const list = [...buckets.values()]
    .map((b) => {
      const rgb: RGB = [b.r / b.n, b.g / b.n, b.b / b.n]
      // saturated colours are more "brand" than greys; keep greys but rank them lower
      return { rgb, score: b.n * (0.35 + saturation(rgb)) }
    })
    .sort((x, y) => y.score - x.score)
  if (list.length === 0) return { primary: [31, 58, 95], accent: [226, 179, 60] }
  const primary = list[0].rgb
  const second = list.find((c) => dist(c.rgb, primary) > 90)
  return { primary, accent: second ? second.rgb : complement(primary) }
}

/** A readable partner colour when the logo has only one colour. */
function complement(p: RGB): RGB {
  return luminance(p) > 0.25 ? mix(p, BLACK, 0.7) : mix(p, WHITE, 0.75)
}

export interface Theme {
  /** Header and heading background (dark enough for light text) */
  primary: string
  /** Buttons, highlights and header text; readable on primary */
  accent: string
  /** Text colour for amounts and emphasis on a white page */
  brand: string
  /** The line under the header and in the PDF */
  rule: string
  /** Text colour on top of an accent button */
  onAccent: string
  /** Light fill for PDF total rows */
  tint: string
}

/** Turns two logo colours into a theme where text is always readable. */
export function buildTheme(primaryIn: RGB, accentIn: RGB): Theme {
  let primary = primaryIn
  for (let i = 0; i < 12 && luminance(primary) > 0.14; i++) primary = mix(primary, BLACK, 0.15)
  let accent = accentIn
  if (dist(accent, primary) < 60) accent = complement(primary)
  for (let i = 0; i < 20 && contrast(accent, primary) < 4.5; i++) accent = mix(accent, WHITE, 0.12)
  let brand = accentIn
  if (dist(brand, WHITE) < 40) brand = primary
  for (let i = 0; i < 20 && contrast(brand, WHITE) < 4.5; i++) brand = mix(brand, BLACK, 0.12)
  const onAccent: RGB = contrast(accent, [17, 17, 17]) >= contrast(accent, WHITE) ? [17, 17, 17] : WHITE
  return {
    primary: rgbToHex(primary),
    accent: rgbToHex(accent),
    brand: rgbToHex(brand),
    rule: rgbToHex(accent),
    onAccent: rgbToHex(onAccent),
    tint: rgbToHex(mix(brand, WHITE, 0.86)),
  }
}

/** Theme when the owner picks the two colours themselves. */
export const themeFromHex = (primary: string, accent: string): Theme => buildTheme(hexToRgb(primary), hexToRgb(accent))
