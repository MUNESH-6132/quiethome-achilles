import '@testing-library/jest-dom/vitest'
import { beforeEach } from 'vitest'
import { currentVersion } from '../src/data/changelog'

beforeEach(() => {
  if (!localStorage.getItem('achilles_last_seen_version')) {
    localStorage.setItem('achilles_last_seen_version', currentVersion)
  }
})
