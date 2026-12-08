import { afterEach, describe, expect, it, vi } from 'vitest'
import { calculateDaysLived, isBirthday } from '../../src/shared/lib/dateUtils'

function setToday(year: number, month: number, day: number) {
  vi.useFakeTimers()
  vi.setSystemTime(new Date(year, month, day, 12))
}

afterEach(() => {
  vi.useRealTimers()
})

describe('calculateDaysLived', () => {
  it('counts whole calendar days from a past birthday', () => {
    setToday(2026, 11, 9)
    expect(calculateDaysLived('2000-12-09')).toBe(9496)
  })

  it('counts leap days', () => {
    setToday(2021, 2, 1)
    expect(calculateDaysLived('2000-02-29')).toBe(7671)
  })

  it('returns 0 for invalid dates', () => {
    setToday(2026, 11, 9)
    expect(calculateDaysLived('')).toBe(0)
    expect(calculateDaysLived('not-a-date')).toBe(0)
    expect(calculateDaysLived('2026-13-01')).toBe(0)
  })

  it('returns 0 for a future birthday', () => {
    setToday(2026, 11, 9)
    expect(calculateDaysLived('2030-01-01')).toBe(0)
  })
})

describe('isBirthday', () => {
  it('matches the month and day regardless of year', () => {
    setToday(2026, 11, 9)
    expect(isBirthday('1990-12-09')).toBe(true)
  })

  it('is false on another day', () => {
    setToday(2026, 11, 9)
    expect(isBirthday('1990-12-10')).toBe(false)
    expect(isBirthday('1990-11-09')).toBe(false)
  })

  it('is false for invalid dates', () => {
    setToday(2026, 11, 9)
    expect(isBirthday('not-a-date')).toBe(false)
  })
})
