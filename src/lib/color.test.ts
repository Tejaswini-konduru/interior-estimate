import { describe, expect, it } from 'vitest'
import { buildTheme, contrast, extractPalette, hexToRgb, type RGB } from './color'

const px = (c: RGB, n: number, a = 255) => Array.from({ length: n }, () => [...c, a]).flat()

describe('extractPalette', () => {
  it('finds the two main colours and ignores white and transparent pixels', () => {
    const data = [...px([255, 255, 255], 500), ...px([10, 10, 10], 300, 0), ...px([31, 58, 95], 200), ...px([242, 193, 78], 80)]
    const p = extractPalette(data)
    expect(Math.abs(p.primary[0] - 31)).toBeLessThan(3)
    expect(Math.abs(p.accent[0] - 242)).toBeLessThan(3)
  })
  it('single-colour logo still gets a partner colour', () => {
    const p = extractPalette(px([200, 30, 30], 100))
    expect(p.accent).not.toEqual(p.primary)
  })
  it('empty image falls back to a default', () => {
    expect(extractPalette([]).primary).toBeTruthy()
  })
})

describe('buildTheme keeps text readable', () => {
  const cases: RGB[][] = [
    [[240, 230, 120], [250, 250, 160]],
    [[20, 20, 20], [30, 30, 30]],
    [[200, 30, 30], [200, 30, 30]],
    [[255, 220, 0], [0, 90, 200]],
    [[40, 120, 90], [250, 250, 250]],
  ]
  for (const [a, b] of cases) {
    it(`primary ${a} accent ${b}`, () => {
      const t = buildTheme(a, b)
      expect(contrast(hexToRgb(t.accent), hexToRgb(t.primary))).toBeGreaterThanOrEqual(4.4)
      expect(contrast(hexToRgb(t.brand), [255, 255, 255])).toBeGreaterThanOrEqual(4.4)
      expect(contrast(hexToRgb(t.onAccent), hexToRgb(t.accent))).toBeGreaterThanOrEqual(4.5)
    })
  }
})

import { generateLogos, initials } from './logo'
describe('generateLogos', () => {
  it('makes six distinct designs with the initials', () => {
    const l = generateLogos('Studio Arka', 'Interiors')
    expect(l).toHaveLength(6)
    expect(new Set(l.map((x) => x.svg)).size).toBe(6)
    expect(l[0].svg).toContain('>SA<')
    expect(initials('arka')).toBe('A')
  })
  it('escapes markup in the name and changes with variant', () => {
    const l = generateLogos('A<b>&"C', '')
    expect(l.every((x) => !x.svg.includes('<b>'))).toBe(true)
    expect(generateLogos('Studio Arka', '', 1)[0].primary).not.toBe(generateLogos('Studio Arka', '', 0)[0].primary)
  })
})

import { LEGACY_THEME, LEGACY_PROFILE } from './profile'
describe('Janvi legacy theme matches the original colours exactly', () => {
  it('values', () => {
    expect(LEGACY_THEME).toEqual({ primary: '#0B0B0B', accent: '#E2B33C', brand: '#E10600', rule: '#E10600', onAccent: '#0B0B0B', tint: '#F6E7B8' })
    expect(LEGACY_PROFILE.source).toBe('legacy')
    expect(LEGACY_PROFILE.logo).toBeUndefined()
  })
})
