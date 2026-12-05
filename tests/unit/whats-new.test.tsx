import { readFileSync } from 'node:fs'
import { beforeEach, describe, expect, it } from 'vitest'
import { act, fireEvent, render, screen } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { ThemeProvider } from '../../src/app/ThemeContext'
import { LabelStyleProvider } from '../../src/app/LabelStyleContext'
import { routes } from '../../src/app/router'
import { changelog, currentVersion } from '../../src/data/changelog'
import { useAuthStore } from '../../src/store/useAuthStore'
import { useUIStore } from '../../src/store/useUIStore'
import { WhatsNewModal } from '../../src/features/shell/WhatsNewModal'

const pkg = JSON.parse(
  readFileSync(`${process.cwd()}/package.json`, 'utf8'),
) as { version: string }

async function renderShell() {
  localStorage.setItem('introSeen', '1')
  localStorage.setItem('setupDone', '1')
  localStorage.setItem('greekLexiconSeen', '1')
  const router = createMemoryRouter(routes, { initialEntries: ['/'] })
  render(
    <ThemeProvider>
      <LabelStyleProvider>
        <RouterProvider router={router} />
      </LabelStyleProvider>
    </ThemeProvider>,
  )
  await act(async () => {
    await Promise.resolve()
  })
}

describe("What's New", () => {
  beforeEach(() => {
    localStorage.clear()
    useUIStore.setState({ isWhatsNewOpen: false })
    useAuthStore.getState().logout()
  })

  it('keeps currentVersion aligned with package.json', () => {
    expect(currentVersion).toBe(pkg.version)
  })

  it('lists the current release notes and records the seen version', () => {
    useUIStore.getState().setWhatsNewOpen(true)
    render(<WhatsNewModal />)

    expect(screen.getByText(`v${currentVersion}`)).toBeTruthy()
    for (const feature of changelog[currentVersion] ?? []) {
      expect(screen.getByText(feature)).toBeTruthy()
    }

    fireEvent.click(screen.getByRole('button', { name: 'Continue' }))
    expect(useUIStore.getState().isWhatsNewOpen).toBe(false)
    expect(localStorage.getItem('achilles_last_seen_version')).toBe(currentVersion)
  })

  it('opens on a version mismatch outside demo mode', async () => {
    localStorage.setItem('achilles_last_seen_version', '0.0.0-prev')
    useAuthStore.getState().login('reader@example.com')

    await renderShell()

    expect(await screen.findByRole('dialog')).toBeTruthy()
  })

  it('does not auto-open in demo mode', async () => {
    localStorage.setItem('achilles_last_seen_version', '0.0.0-prev')
    useAuthStore.getState().loginDemo()

    await renderShell()

    expect(screen.queryByRole('dialog')).toBeNull()
  })
})
