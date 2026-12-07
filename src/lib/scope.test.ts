import { describe, expect, it } from 'vitest'
import { DEFAULT_SCOPE_TEXT, isEditedScope, parseScope, togglePrefix } from './scope'
import { TERMS } from '../data/terms'

describe('scope text format', () => {
  it('turns headings, bullets, bold lines and plain lines into blocks', () => {
    const b = parseScope('## 1. Plywood\nWe use plywood.\nKey Features:\n- Boiling Water Proof\n• Anti-Termite\n\nThanks')
    expect(b).toEqual([
      { kind: 'h', text: '1. Plywood' },
      { kind: 'p', text: 'We use plywood.' },
      { kind: 'label', text: 'Key Features:' },
      { kind: 'b', text: 'Boiling Water Proof' },
      { kind: 'b', text: 'Anti-Termite' },
      { kind: 'gap', text: '' },
      { kind: 'p', text: 'Thanks' },
    ])
  })
  it('tidies blank lines: none at the ends, one in a row, none before a heading', () => {
    const b = parseScope('\n\nHello\n\n\n\nWorld\n\n## Next\n\n')
    expect(b.map((x) => x.kind)).toEqual(['p', 'gap', 'p', 'h'])
  })
  it('blank text gives no blocks', () => {
    expect(parseScope('  \n \n')).toEqual([])
  })
  it('the standard text keeps every heading, bullet and the sign-off from the sample', () => {
    const b = parseScope(DEFAULT_SCOPE_TEXT)
    expect(b.filter((x) => x.kind === 'h')).toHaveLength(TERMS.filter((t) => t.kind === 'h').length)
    expect(b.filter((x) => x.kind === 'b')).toHaveLength(TERMS.filter((t) => t.kind === 'b').length)
    expect(b.at(-1)?.text).toBe('(SivaKrishna Sunkara)')
    expect(b[0]).toEqual({ kind: 'h', text: '1. Plywood Specification' })
    expect(DEFAULT_SCOPE_TEXT).toContain('Janvi Interiors the opportunity')
  })
  it('knows when the text was edited', () => {
    expect(isEditedScope(DEFAULT_SCOPE_TEXT + '\n', DEFAULT_SCOPE_TEXT)).toBe(false)
    expect(isEditedScope(DEFAULT_SCOPE_TEXT + ' extra', DEFAULT_SCOPE_TEXT)).toBe(true)
  })
})

describe('Heading and Bullet buttons', () => {
  it('adds and removes a heading on the selected line', () => {
    const a = togglePrefix('one\ntwo\nthree', 5, 5, '## ')
    expect(a.text).toBe('one\n## two\nthree')
    expect(togglePrefix(a.text, a.start, a.end, '## ').text).toBe('one\ntwo\nthree')
  })
  it('makes several selected lines bullets and skips blank lines', () => {
    const r = togglePrefix('a\n\nb\nc', 0, 6, '- ')
    expect(r.text).toBe('- a\n\n- b\n- c')
  })
  it('switches a bullet into a heading', () => {
    expect(togglePrefix('- item', 2, 2, '## ').text).toBe('## item')
  })
})

describe('commercial scope', () => {
  it('uses laminate wording and the furniture note', async () => {
    const { COMMERCIAL_SCOPE_TEXT } = await import('./scope')
    expect(COMMERCIAL_SCOPE_TEXT).toContain('## 4. Laminate Finish')
    expect(COMMERCIAL_SCOPE_TEXT).toContain('12 mm plywood for panelling')
    expect(COMMERCIAL_SCOPE_TEXT).toContain('not providing furniture')
    expect(COMMERCIAL_SCOPE_TEXT).not.toMatch(/Veneer|children|Balconies/)
  })
})

describe('generic scope template', () => {
  it('has no brand names or Janvi wording', async () => {
    const { genericScopeText } = await import('./genericScope')
    const t = genericScopeText('Studio Arka', 'Arjun')
    expect(t).not.toMatch(/Janvi|SIAMPLY|Hettich|Saint Gobain|Asian|Siva/i)
    expect(t).toContain('Studio Arka')
    expect(t).toContain('(Arjun)')
    expect(parseScope(t).length).toBeGreaterThan(20)
  })
})
