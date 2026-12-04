import { CLOSING, SIGN_OFF, TERMS } from '../data/terms'

/** One printed piece of the scope of work. */
export interface ScopeBlock {
  kind: 'h' | 'p' | 'label' | 'b' | 'gap'
  text: string
}

/** The standard wording as plain text, in the format the editor uses. */
export function scopeToText(): string {
  const out: string[] = []
  TERMS.forEach((b, i) => {
    if (b.kind === 'h') out.push(...(i > 0 ? [''] : []), `## ${b.text}`)
    else if (b.kind === 'b') out.push(`- ${b.text}`)
    else if (b.kind === 'label') out.push(b.text.endsWith(':') ? b.text : `${b.text}:`)
    else out.push(b.text)
  })
  out.push('')
  CLOSING.forEach((c) => out.push(c, ''))
  out.push(...SIGN_OFF)
  return out.join('\n')
}

export const DEFAULT_SCOPE_TEXT = scopeToText()

/**
 * Turns the typed text into printable blocks.
 *   "## text" heading, "- text" bullet, a line ending in ":" bold, a blank line a small gap.
 */
export function parseScope(text: string): ScopeBlock[] {
  const raw: ScopeBlock[] = text
    .replace(/\r\n?/g, '\n')
    .split('\n')
    .map((line): ScopeBlock => {
      const t = line.trim()
      if (!t) return { kind: 'gap', text: '' }
      const h = /^#{1,3}\s*(.+)$/.exec(t)
      if (h) return { kind: 'h', text: h[1].trim() }
      const b = /^[-•]\s+(.+)$/.exec(t)
      if (b) return { kind: 'b', text: b[1].trim() }
      if (t.endsWith(':')) return { kind: 'label', text: t }
      return { kind: 'p', text: t }
    })
  // Tidy the gaps: none at the start or end, one at most in a row, none right before a heading
  // (headings already leave space above them).
  const out: ScopeBlock[] = []
  for (const blk of raw) {
    if (blk.kind === 'gap') {
      if (out.length === 0 || out[out.length - 1].kind === 'gap') continue
    } else if (blk.kind === 'h' && out[out.length - 1]?.kind === 'gap') {
      out.pop()
    }
    out.push(blk)
  }
  while (out.at(-1)?.kind === 'gap') out.pop()
  return out
}

const norm = (s: string) => s.replace(/\r\n?/g, '\n').trim()

/** True when the text differs from the standard text. */
export function isEditedScope(text: string, standard: string): boolean {
  return norm(text) !== norm(standard)
}

/** Toggle a "## " or "- " prefix on every non-empty line in the selected lines. Returns the new text and selection. */
export function togglePrefix(text: string, start: number, end: number, prefix: '## ' | '- '): { text: string; start: number; end: number } {
  const lineStart = text.lastIndexOf('\n', start - 1) + 1
  const nl = text.indexOf('\n', end)
  const lineEnd = nl === -1 ? text.length : nl
  const lines = text.slice(lineStart, lineEnd).split('\n')
  const hasPrefix = (l: string) => l.startsWith(prefix) || (prefix === '## ' && /^#{1,3}\s/.test(l))
  const allHave = lines.filter((l) => l.trim()).every(hasPrefix)
  const strip = (l: string) => l.replace(/^(#{1,3}\s+|[-•]\s+)/, '')
  const changed = lines.map((l) => (!l.trim() ? l : allHave ? strip(l) : prefix + strip(l)))
  const block = changed.join('\n')
  return { text: text.slice(0, lineStart) + block + text.slice(lineEnd), start: lineStart, end: lineStart + block.length }
}
