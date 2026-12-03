import { beforeEach, describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { LabelStyleProvider } from '../../src/app/LabelStyleContext'
import { ThemeProvider } from '../../src/app/ThemeContext'
import { HomePage } from '../../src/features/home/HomePage'
import { SettingsPage } from '../../src/features/settings/SettingsPage'

function renderPage(page: React.ReactNode) {
  return render(
    <ThemeProvider>
      <LabelStyleProvider>
        <MemoryRouter>{page}</MemoryRouter>
      </LabelStyleProvider>
    </ThemeProvider>,
  )
}

describe('Release 1 pages', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('renders the three Home morning blocks', async () => {
    renderPage(<HomePage />)

    expect(await screen.findByRole('heading', { name: 'Currently Reading' })).toBeTruthy()
    expect(screen.getByRole('heading', { name: 'Watchlist' })).toBeTruthy()
    expect(screen.getByRole('heading', { name: 'Timeline' })).toBeTruthy()
  })

  it('renders Settings export and delete actions', () => {
    renderPage(<SettingsPage />)

    expect(screen.getByRole('button', { name: 'Export JSON' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Delete account' })).toBeTruthy()
  })
})
