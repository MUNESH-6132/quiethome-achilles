import { describe, it, expect } from 'vitest'
import { plain } from '../../src/i18n/plain'
import { greek } from '../../src/i18n/greek'
import { APP_NAME } from '../../src/shared/config'

describe('i18n', () => {
  it('greek has the same keys as plain', () => {
    expect(Object.keys(greek).sort()).toEqual(Object.keys(plain).sort())
  })

  it('app.name comes from APP_NAME', () => {
    expect(plain['app.name']).toBe(APP_NAME)
  })
})