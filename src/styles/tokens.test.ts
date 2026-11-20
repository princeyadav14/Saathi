import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

// Reads the real tokens from index.css so the CSS stays the single source of truth.
const css = readFileSync(fileURLToPath(new URL('./index.css', import.meta.url)), 'utf8')

function token(name: string): string {
  const m = css.match(new RegExp(`--color-${name}:[ \\t]*(#[0-9a-fA-F]{6})`))
  if (!m?.[1]) throw new Error(`token --color-${name} not found`)
  return m[1]
}

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  }) as [number, number, number]
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number]
  return (hi + 0.05) / (lo + 0.05)
}

describe('design tokens', () => {
  it('match the brief (CLAUDE.md §8)', () => {
    expect(token('ink').toLowerCase()).toBe('#0a0a0a')
    expect(token('subtle').toLowerCase()).toBe('#f3f3f3')
    expect(token('line').toLowerCase()).toBe('#e2e2e2')
    expect(token('muted').toLowerCase()).toBe('#6b6b6b')
    expect(token('match').toLowerCase()).toBe('#16a34a')
  })

  // Every foreground/background pair the UI uses for normal-size text must be ≥ 4.5:1.
  const textPairs: [fg: string, bg: string][] = [
    ['ink', 'surface'],
    ['muted', 'surface'],
    ['muted', 'subtle'],
    ['surface', 'ink'],
    ['surface', 'match-strong'],
    ['match-ink', 'match-soft'],
    ['flex-ink', 'flex-soft'],
    ['danger', 'danger-soft'],
    ['ink', 'subtle'],
  ]
  it.each(textPairs)('%s text on %s passes WCAG AA (4.5:1)', (fg, bg) => {
    expect(contrast(token(fg), token(bg))).toBeGreaterThanOrEqual(4.5)
  })

  it('plain match green is too light for text, so it is reserved for fills and icons', () => {
    expect(contrast(token('match'), token('surface'))).toBeLessThan(4.5)
    // ...but still clears the 3:1 bar for non-text UI (icons, dots, borders).
    expect(contrast(token('match'), token('surface'))).toBeGreaterThanOrEqual(3)
  })
})
