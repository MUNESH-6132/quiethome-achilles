/// <reference types="node" />
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

const cssRaw = readFileSync(resolve(process.cwd(), 'src/styles/globals.css'), 'utf8')

function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace('#', '')
  const full = h.length === 3
    ? h.split('').map((c) => c + c).join('')
    : h
  const n = parseInt(full, 16)
  return [(n >> 16) & 0xff, (n >> 8) & 0xff, n & 0xff]
}

function linearise(c: number): number {
  const s = c / 255
  return s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4)
}

function relativeLuminance([r, g, b]: [number, number, number]): number {
  return 0.2126 * linearise(r) + 0.7152 * linearise(g) + 0.0722 * linearise(b)
}

function contrast(hex1: string, hex2: string): number {
  const l1 = relativeLuminance(hexToRgb(hex1))
  const l2 = relativeLuminance(hexToRgb(hex2))
  const lighter = Math.max(l1, l2)
  const darker = Math.min(l1, l2)
  return (lighter + 0.05) / (darker + 0.05)
}

function extractSection(block: string): Record<string, string> {
  const tokens: Record<string, string> = {}
  const re = /--([a-z][a-z0-9-]*):\s*([^;]+);/g
  let m: RegExpExecArray | null
  while ((m = re.exec(block)) !== null) {
    const key = m[1]
    const val = m[2]
    if (key !== undefined && val !== undefined) {
      tokens[key] = val
    }
  }
  return tokens
}

const rootMatch = cssRaw.match(/:root\s*\{([^}]+)\}/)
const lightMatch = cssRaw.match(/\[data-theme='light'\]\s*\{([^}]+)\}/)

const dark = rootMatch?.[1] ? extractSection(rootMatch[1]) : {}
const light = lightMatch?.[1] ? extractSection(lightMatch[1]) : {}

function tok(map: Record<string, string>, key: string): string {
  const v = map[key]
  if (!v) throw new Error(`Token --${key} not found`)
  const alias = v.match(/^var\(--([a-z][a-z0-9-]*)\)$/)
  return alias?.[1] ? tok(map, alias[1]) : v
}

describe('contrast: dark tokens are pinned', () => {
  const expected: Record<string, string> = {
    bg: '#121316',
    surface: '#1C1D21',
    'surface-raised': '#26272C',
    fg: '#FBF9F5',
    muted: '#A39C90',
    'border-strong': '#7A7368',
    divider: 'rgba(251, 249, 245, 0.15)',
    accent: '#E5484D',
    'accent-fg': '#100F0E',
    'accent-text': '#F05A60',
  }

  it.each(Object.entries(expected))('--%s is %s', (key, value) => {
    expect(tok(dark, key).toLowerCase()).toBe(value.toLowerCase())
  })
})

describe('contrast: dark tokens', () => {
  it('fg on bg >= 4.5', () => {
    expect(contrast(tok(dark, 'fg'), tok(dark, 'bg'))).toBeGreaterThanOrEqual(4.5)
  })
  it('fg on surface >= 4.5', () => {
    expect(contrast(tok(dark, 'fg'), tok(dark, 'surface'))).toBeGreaterThanOrEqual(4.5)
  })
  it('muted on bg >= 4.5', () => {
    expect(contrast(tok(dark, 'muted'), tok(dark, 'bg'))).toBeGreaterThanOrEqual(4.5)
  })
  it('muted on surface >= 4.5', () => {
    expect(contrast(tok(dark, 'muted'), tok(dark, 'surface'))).toBeGreaterThanOrEqual(4.5)
  })
  it('accent-fg on accent >= 4.5', () => {
    expect(contrast(tok(dark, 'accent-fg'), tok(dark, 'accent'))).toBeGreaterThanOrEqual(4.5)
  })
  it('border-strong on bg >= 3.0', () => {
    expect(contrast(tok(dark, 'border-strong'), tok(dark, 'bg'))).toBeGreaterThanOrEqual(3.0)
  })
  it('border-strong on surface >= 3.0', () => {
    expect(contrast(tok(dark, 'border-strong'), tok(dark, 'surface'))).toBeGreaterThanOrEqual(3.0)
  })
  it('border-strong on surface-raised >= 3.0', () => {
    expect(contrast(tok(dark, 'border-strong'), tok(dark, 'surface-raised'))).toBeGreaterThanOrEqual(3.0)
  })
  it('focus on bg >= 3.0', () => {
    expect(contrast(tok(dark, 'focus'), tok(dark, 'bg'))).toBeGreaterThanOrEqual(3.0)
  })
  it('accent-text on bg >= 4.5', () => {
    expect(contrast(tok(dark, 'accent-text'), tok(dark, 'bg'))).toBeGreaterThanOrEqual(4.5)
  })
  it('accent-text on surface >= 4.5', () => {
    expect(contrast(tok(dark, 'accent-text'), tok(dark, 'surface'))).toBeGreaterThanOrEqual(4.5)
  })
})

describe('contrast: light tokens', () => {
  it('fg on bg >= 4.5', () => {
    expect(contrast(tok(light, 'fg'), tok(light, 'bg'))).toBeGreaterThanOrEqual(4.5)
  })
  it('fg on surface >= 4.5', () => {
    expect(contrast(tok(light, 'fg'), tok(light, 'surface'))).toBeGreaterThanOrEqual(4.5)
  })
  it('muted on bg >= 4.5', () => {
    expect(contrast(tok(light, 'muted'), tok(light, 'bg'))).toBeGreaterThanOrEqual(4.5)
  })
  it('muted on surface >= 4.5', () => {
    expect(contrast(tok(light, 'muted'), tok(light, 'surface'))).toBeGreaterThanOrEqual(4.5)
  })
  it('accent-fg on accent >= 4.5', () => {
    expect(contrast(tok(light, 'accent-fg'), tok(light, 'accent'))).toBeGreaterThanOrEqual(4.5)
  })
  it('border-strong on bg >= 3.0', () => {
    expect(contrast(tok(light, 'border-strong'), tok(light, 'bg'))).toBeGreaterThanOrEqual(3.0)
  })
  it('border-strong on surface >= 3.0', () => {
    expect(contrast(tok(light, 'border-strong'), tok(light, 'surface'))).toBeGreaterThanOrEqual(3.0)
  })
  it('border-strong on surface-raised >= 3.0', () => {
    expect(contrast(tok(light, 'border-strong'), tok(light, 'surface-raised'))).toBeGreaterThanOrEqual(3.0)
  })
  it('focus on bg >= 3.0', () => {
    expect(contrast(tok(light, 'focus'), tok(light, 'bg'))).toBeGreaterThanOrEqual(3.0)
  })
  it('accent-text on bg >= 4.5', () => {
    expect(contrast(tok(light, 'accent-text'), tok(light, 'bg'))).toBeGreaterThanOrEqual(4.5)
  })
  it('accent-text on surface >= 4.5', () => {
    expect(contrast(tok(light, 'accent-text'), tok(light, 'surface'))).toBeGreaterThanOrEqual(4.5)
  })
})
