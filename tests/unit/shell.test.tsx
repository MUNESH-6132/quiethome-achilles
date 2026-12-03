import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent, act, within, waitFor } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { ThemeProvider } from '../../src/app/ThemeContext'
import { LabelStyleProvider } from '../../src/app/LabelStyleContext'
import { routes } from '../../src/app/router'

function renderRouter(initialEntry = '/', showIntro = false) {
  localStorage.setItem('introSeen', showIntro ? '0' : '1')
  localStorage.setItem('setupDone', showIntro ? '0' : '1')
  const memRouter = createMemoryRouter(routes, { initialEntries: [initialEntry] })
  return { memRouter, ...render(
    <ThemeProvider>
      <LabelStyleProvider>
        <RouterProvider router={memRouter} />
      </LabelStyleProvider>
    </ThemeProvider>
  )}
}

describe('AppShell navigation', () => {
  it('renders the five primary links in desktop and mobile navigation', () => {
    renderRouter('/')
    const desktopLinks = [
      /Home|Agora/i,
      /Books|Bibliotheke/i,
      /Movies|Theatron/i,
      /Journal|Hypomnemata/i,
      /To Do and Timer|Ergon and Kairos/i,
    ]
    const mobileLinks = [
      /Home|Agora/i,
      /Books|Bibliotheke/i,
      /Movies|Theatron/i,
      /Journal|Hypomnemata/i,
      /^To Do$/i,
    ]
    for (const [navName, expectedLinks] of [
      ['Main navigation', desktopLinks],
      ['Bottom navigation', mobileLinks],
    ] as const) {
      const nav = within(screen.getByRole('navigation', { name: navName }))
      expect(nav.getAllByRole('link')).toHaveLength(5)
      for (const name of expectedLinks) {
        expect(nav.getByRole('link', { name })).toBeTruthy()
      }
      expect(nav.queryByRole('link', { name: /Habits|Askesis/i })).toBeNull()
      expect(nav.queryByRole('link', { name: /^(Focus|Kairos)$/i })).toBeNull()
      expect(nav.queryByRole('link', { name: /Letters|Epistole/i })).toBeNull()
    }
  })

  it('hides both navigation regions on public pages', () => {
    renderRouter('/login')

    expect(screen.queryByRole('navigation', { name: 'Main navigation' })).toBeNull()
    expect(screen.queryByRole('navigation', { name: 'Bottom navigation' })).toBeNull()
  })

  it('opens the Profile menu and navigates to Settings and Sign out', async () => {
    const { memRouter } = renderRouter('/')
    const profileButton = screen.getAllByRole('button', { name: 'Profile' })[0]!
    expect(profileButton.getAttribute('aria-expanded')).toBe('false')
    fireEvent.click(profileButton)
    expect(profileButton.getAttribute('aria-expanded')).toBe('true')
    fireEvent.click(screen.getByRole('link', { name: 'Settings' }))
    expect(memRouter.state.location.pathname).toBe('/settings')
    fireEvent.click(screen.getAllByRole('button', { name: 'Profile' })[0]!)
    fireEvent.click(screen.getByRole('button', { name: 'Sign out' }))
    await waitFor(() => expect(memRouter.state.location.pathname).toBe('/login'))
  })

  it('allows the intro popup to be skipped', () => {
    renderRouter('/', true)
    expect(screen.getByRole('heading', { name: 'Choose your words' })).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Skip intro' }))
    expect(localStorage.getItem('introSeen')).toBe('1')
    expect(screen.getByRole('heading', { name: 'Make it yours' })).toBeTruthy()
  })

  it('Theme toggle updates data-theme on documentElement', () => {
    renderRouter('/')
    const toggleBtn = screen.getAllByRole('button', { name: /Light|Dark/i })[0]!
    expect(document.documentElement.dataset.theme).toBe('dark')
    fireEvent.click(toggleBtn)
    expect(document.documentElement.dataset.theme).toBe('light')
    fireEvent.click(toggleBtn)
    expect(document.documentElement.dataset.theme).toBe('dark')
  })

  it('LabelStyle toggle switches Home label to Agora (greek)', () => {
    renderRouter('/settings')
    const greekRadio = screen.getByRole('radio', { name: /Greek/i })
    fireEvent.click(greekRadio)
    renderRouter('/')
    expect(screen.getAllByText('Agora').length).toBeGreaterThan(0)
  })

  it('first switch to greek auto-opens the lexicon modal', () => {
    localStorage.clear()
    renderRouter('/settings')
    const greekRadio = screen.getByRole('radio', { name: /Greek/i })
    fireEvent.click(greekRadio)
    expect(screen.getByRole('dialog')).toBeTruthy()
  })

  it('closing the modal persists greekLexiconSeen', () => {
    localStorage.clear()
    renderRouter('/settings')
    const greekRadio = screen.getByRole('radio', { name: /Greek/i })
    fireEvent.click(greekRadio)
    const closeBtn = screen.getByRole('button', { name: /Close/i })
    fireEvent.click(closeBtn)
    expect(localStorage.getItem('greekLexiconSeen')).toBe('1')
  })

  it('does not auto-reopen after seen', () => {
    localStorage.setItem('greekLexiconSeen', '1')
    localStorage.setItem('labelStyle', 'plain')
    renderRouter('/settings')
    const greekRadio = screen.getByRole('radio', { name: /Greek/i })
    fireEvent.click(greekRadio)
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('lexicon opens and renders all 10 index entries', () => {
    localStorage.setItem('greekLexiconSeen', '1')
    renderRouter('/settings')
    fireEvent.click(screen.getByRole('button', { name: /View Greek Lexicon/i }))
    expect(screen.getByRole('dialog')).toBeTruthy()
    for (const name of [
      'Agora',
      'Bibliotheke',
      'Theatron',
      'Hypomnemata',
      'Askesis',
      'Kairos',
      'Epistole',
      'Philia',
      'Chronos',
      'Oikos',
    ]) {
      expect(screen.getAllByText(new RegExp(name)).length).toBeGreaterThan(0)
    }
  })

  it('clicking an index button opens the detail view with its 3 actions', () => {
    localStorage.setItem('greekLexiconSeen', '1')
    renderRouter('/settings')
    fireEvent.click(screen.getByRole('button', { name: /View Greek Lexicon/i }))
    const indexBtn = screen
      .getAllByRole('button')
      .find((b) => b.textContent?.trim() === 'BibliothekeBooks')
    expect(indexBtn).toBeTruthy()
    fireEvent.click(indexBtn!)
    expect(screen.getByRole('heading', { name: 'Bibliotheke' })).toBeTruthy()
    const actions = screen.getAllByRole('listitem')
    expect(actions.length).toBeGreaterThanOrEqual(3)
  })

  it('close button dismisses the modal', () => {
    localStorage.setItem('greekLexiconSeen', '1')
    renderRouter('/settings')
    fireEvent.click(screen.getByRole('button', { name: /View Greek Lexicon/i }))
    const indexBtn = screen
      .getAllByRole('button')
      .find((b) => b.textContent?.trim() === 'BibliothekeBooks')
    expect(indexBtn).toBeTruthy()
    fireEvent.click(indexBtn!)
    expect(screen.getByRole('dialog')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Close' }))
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('lexicon does not auto-advance on a timer', () => {
    vi.useFakeTimers()
    try {
      localStorage.setItem('greekLexiconSeen', '1')
      renderRouter('/settings')
      fireEvent.click(screen.getByRole('button', { name: /View Greek Lexicon/i }))
      const activeName = () =>
        screen
          .getAllByRole('button')
          .find((b) => b.getAttribute('aria-current') === 'true')?.textContent ?? ''
      expect(activeName()).toContain('Agora')
      act(() => {
        vi.advanceTimersByTime(12000)
      })
      expect(activeName()).toContain('Agora')
    } finally {
      vi.useRealTimers()
    }
  })

  it('theme toggle exposes a visible tooltip and aria-label', () => {
    renderRouter('/')
    const toggle = screen.getAllByRole('button', { name: /Switch to (light|dark) mode/i })[0]!
    expect(toggle.getAttribute('title')).toMatch(/Switch to (light|dark) mode/)
    expect(screen.getAllByRole('tooltip').length).toBeGreaterThan(0)
  })

  it('compact header theme toggle has 44px min size', () => {
    renderRouter('/')
    const toggleBtn = screen.getAllByRole('button', { name: /Light|Dark/i })[0]!
    expect(toggleBtn.className).toMatch(/min-w-\[44px\]/)
  })

  it('PageTitle renders an h1 on section pages', () => {
    renderRouter('/books')
    expect(screen.getByRole('heading', { level: 1 })).toBeTruthy()
  })

  it('renders NotFoundPage on unknown route', () => {
    renderRouter('/this-does-not-exist')
    expect(screen.getByText(/page not found/i)).toBeTruthy()
  })

  it('route switch renders new section title', () => {
    renderRouter('/')
    // Home section renders
    expect(screen.getAllByText(/Home|Agora/i).length).toBeGreaterThan(0)
    // Navigate to /books by clicking the Books link
    const booksLink = screen.getAllByRole('link', { name: /Books|Bibliotheke/i })[0]!
    fireEvent.click(booksLink)
    expect(screen.getAllByText(/Books|Bibliotheke/i).length).toBeGreaterThan(0)
  })

  it('desktop indicator style contains no NaN', () => {
    renderRouter('/')
    // The indicator span is aria-hidden; query by its distinctive class
    const indicator = document.querySelector('[aria-hidden="true"].bg-accent') as HTMLElement | null
    if (indicator) {
      const transform = indicator.style.transform
      expect(transform).not.toMatch(/NaN/)
    }
  })
})
