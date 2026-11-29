import { describe, it, expect } from 'vitest'
import { LEXICON } from '../../src/i18n/lexicon'
import { plain } from '../../src/i18n/plain'
import { greek } from '../../src/i18n/greek'

describe('lexicon', () => {
  it('has exactly 10 entries', () => {
    expect(LEXICON).toHaveLength(10)
  })

  it('has unique keys', () => {
    const keys = LEXICON.map((entry) => entry.key)
    expect(new Set(keys).size).toBe(keys.length)
  })

  it('numbers run 01 to 10 in sequence', () => {
    expect(LEXICON.map((entry) => entry.number)).toEqual([
      '01',
      '02',
      '03',
      '04',
      '05',
      '06',
      '07',
      '08',
      '09',
      '10',
    ])
  })

  it('greek matches the greek dictionary for nav.<key>', () => {
    for (const entry of LEXICON) {
      expect(entry.greek).toBe(greek[`nav.${entry.key}` as keyof typeof greek])
    }
  })

  it('plain matches the plain dictionary for nav.<key>', () => {
    for (const entry of LEXICON) {
      expect(entry.plain).toBe(plain[`nav.${entry.key}` as keyof typeof plain])
    }
  })

  it('has no empty strings in any field', () => {
    for (const entry of LEXICON) {
      expect(entry.key).not.toBe('')
      expect(entry.number).not.toBe('')
      expect(entry.greek).not.toBe('')
      expect(entry.plain).not.toBe('')
      expect(entry.meaning).not.toBe('')
      expect(entry.inApp).not.toBe('')
      for (const action of entry.actions) {
        expect(action).not.toBe('')
      }
    }
  })

  it('actions array has length exactly 3', () => {
    for (const entry of LEXICON) {
      expect(entry.actions).toHaveLength(3)
    }
  })

  it('meaning and inApp are under 100 characters', () => {
    for (const entry of LEXICON) {
      expect(entry.meaning.length).toBeLessThan(100)
      expect(entry.inApp.length).toBeLessThan(100)
    }
  })

  it('each action is under 70 characters', () => {
    for (const entry of LEXICON) {
      for (const action of entry.actions) {
        expect(action.length).toBeLessThan(70)
      }
    }
  })

  it('has zero em dashes, Sealed, and Locked', () => {
    const serialized = JSON.stringify(LEXICON)
    expect(serialized).not.toContain('\u2014')
    expect(serialized).not.toContain('Sealed')
    expect(serialized).not.toContain('Locked')
  })
})