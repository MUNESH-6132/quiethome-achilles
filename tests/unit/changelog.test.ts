import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { CHANGELOG } from '../../src/content/changelog'

const pkg = JSON.parse(
  readFileSync(`${process.cwd()}/package.json`, 'utf8')
) as { version: string }

describe('CHANGELOG', () => {
  it('includes the current package.json version', () => {
    expect(CHANGELOG.map((entry) => entry.version)).toContain(pkg.version)
  })

  it('has at most 3 items per entry', () => {
    for (const entry of CHANGELOG) {
      expect(entry.items.length).toBeLessThanOrEqual(3)
    }
  })

  it('contains no em dashes', () => {
    expect(JSON.stringify(CHANGELOG)).not.toMatch(/\u2014/)
  })

  it('contains no Sealed or Locked wording', () => {
    expect(JSON.stringify(CHANGELOG)).not.toMatch(/Sealed|Locked/)
  })
})
