import { beforeEach, describe, expect, it } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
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

    const readingHeading = await screen.findByRole('heading', { name: 'Currently Reading' })
    const watchlistHeading = screen.getByRole('heading', { name: 'Watchlist' })
    const timelineHeading = screen.getByRole('heading', { name: 'Timeline' })
    expect(readingHeading.closest('section')).toBe(
      screen.getByRole('region', { name: 'Currently Reading' }),
    )
    expect(watchlistHeading.closest('section')).toBe(
      screen.getByRole('region', { name: 'Watchlist' }),
    )
    expect(timelineHeading.closest('section')).toBe(
      screen.getByRole('region', { name: 'Timeline' }),
    )
    expect(document.querySelector('img[src^="http"]')).toBeNull()

    const readingCard = screen.getByRole('button', { name: 'Update page' }).closest('article')
    expect(readingCard?.className).toContain('p-4')
    expect(readingCard?.className).toContain('md:p-6')
    expect(screen.getByRole('button', { name: 'Update page' }).className).toContain('min-h-11')
    expect(screen.getByRole('link', { name: 'All books' }).className).toContain('min-h-11')
    expect(screen.getByRole('link', { name: 'Full queue' }).className).toContain('min-h-11')

    const container = readingHeading.closest('.mx-auto')
    expect(container?.className).toContain('space-y-6')
    expect(container?.className).toContain('md:space-y-10')
  })

  it('renders Settings export and delete actions', async () => {
    renderPage(<SettingsPage />)

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Export JSON' })).not.toBeDisabled()
    })
    expect(screen.getByRole('button', { name: 'Export JSON' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Delete account' })).toBeTruthy()
  })
})
