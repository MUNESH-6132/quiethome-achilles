import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent, act, within, waitFor } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { ThemeProvider } from '../../src/app/ThemeContext'
import { LabelStyleProvider } from '../../src/app/LabelStyleContext'
import { routes } from '../../src/app/router'
import { useAuthStore } from '../../src/store/useAuthStore'
import { currentVersion } from '../../src/data/releaseNotes'

async function renderRouter(initialEntry = '/', showIntro = false) {
  localStorage.setItem('introSeen', showIntro ? '0' : '1')
  localStorage.setItem('setupDone', showIntro ? '0' : '1')
  localStorage.setItem('achilles_last_seen_version', currentVersion)
  if (initialEntry === '/login' || initialEntry === '/signup') {
    useAuthStore.getState().logout()
  } else {
    useAuthStore.getState().loginDemo()
  }
  const memRouter = createMemoryRouter(routes, { initialEntries: [initialEntry] })
  const rendered = render(
    <ThemeProvider>
      <LabelStyleProvider>
        <RouterProvider router={memRouter} />
      </LabelStyleProvider>
    </ThemeProvider>
  )
  await act(async () => {
    await Promise.resolve()
  })
  return { memRouter, ...rendered }
}

describe('AppShell navigation', () => {
  it('renders the five primary links in the responsive FloatingDock', async () => {
    await renderRouter('/')
    const dock = within(screen.getByRole('navigation', { name: 'Primary navigation' }))
    expect(screen.getAllByRole('navigation')).toHaveLength(1)
    expect(dock.getAllByRole('link')).toHaveLength(5)
    for (const name of [
      /Home/i,
      /Books/i,
      /Movies and Series/i,
      /Journal/i,
      /To Do and Timer/i,
    ]) {
      expect(dock.getByRole('link', { name })).toBeTruthy()
    }
  })

  it('hides both navigation regions on public pages', async () => {
    await renderRouter('/login')

    expect(screen.queryByRole('navigation', { name: 'Main navigation' })).toBeNull()
    expect(screen.queryByRole('navigation', { name: 'Bottom navigation' })).toBeNull()
  })

  it('opens the Profile menu and navigates to Settings and Sign out', async () => {
    const { memRouter } = await renderRouter('/')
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

  it('allows the intro popup to be skipped', async () => {
    await renderRouter('/', true)
    expect(screen.getByRole('heading', { name: 'Choose how your archive speaks' })).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Skip intro' }))
    expect(localStorage.getItem('introSeen')).toBe('1')
    expect(screen.getByRole('heading', { name: 'Three quiet anchors' })).toBeTruthy()
  })

  it('appearance can be changed from Settings', async () => {
    localStorage.setItem('theme', 'dark')
    await renderRouter('/settings')
    expect(document.documentElement.dataset.theme).toBe('dark')
    fireEvent.click(await screen.findByRole('radio', { name: /Light/i }))
    await waitFor(() => expect(document.documentElement.dataset.theme).toBe('light'))
  })

  it('LabelStyle toggle switches Home label to Agora (greek)', async () => {
    await renderRouter('/settings')
    const greekRadio = await screen.findByRole('radio', { name: /Greek/i })
    fireEvent.click(greekRadio)
    await renderRouter('/')
    expect(await screen.findAllByText('Agora')).not.toHaveLength(0)
  })

  it('first switch to greek auto-opens the lexicon modal', async () => {
    localStorage.clear()
    await renderRouter('/settings')
    const greekRadio = await screen.findByRole('radio', { name: /Greek/i })
    fireEvent.click(greekRadio)
    expect(screen.getByRole('dialog')).toBeTruthy()
  })

  it('closing the modal persists greekLexiconSeen', async () => {
    localStorage.clear()
    await renderRouter('/settings')
    const greekRadio = await screen.findByRole('radio', { name: /Greek/i })
    fireEvent.click(greekRadio)
    const closeBtn = screen.getByRole('button', { name: /Close/i })
    fireEvent.click(closeBtn)
    expect(localStorage.getItem('greekLexiconSeen')).toBe('1')
  })

  it('does not auto-reopen after seen', async () => {
    localStorage.setItem('greekLexiconSeen', '1')
    localStorage.setItem('labelStyle', 'plain')
    await renderRouter('/settings')
    const greekRadio = await screen.findByRole('radio', { name: /Greek/i })
    fireEvent.click(greekRadio)
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('lexicon opens and renders all 10 index entries', async () => {
    localStorage.setItem('greekLexiconSeen', '1')
    await renderRouter('/settings')
    fireEvent.click(await screen.findByRole('button', { name: /View Greek Lexicon/i }))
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

  it('clicking an index button opens the detail view with its 3 actions', async () => {
    localStorage.setItem('greekLexiconSeen', '1')
    await renderRouter('/settings')
    fireEvent.click(await screen.findByRole('button', { name: /View Greek Lexicon/i }))
    const indexBtn = screen
      .getAllByRole('button')
      .find((b) => b.textContent?.trim() === 'BibliothekeBooks')
    expect(indexBtn).toBeTruthy()
    fireEvent.click(indexBtn!)
    expect(screen.getByRole('heading', { name: 'Bibliotheke' })).toBeTruthy()
    const actions = screen.getAllByRole('listitem')
    expect(actions.length).toBeGreaterThanOrEqual(3)
  })

  it('close button dismisses the modal', async () => {
    localStorage.setItem('greekLexiconSeen', '1')
    await renderRouter('/settings')
    fireEvent.click(await screen.findByRole('button', { name: /View Greek Lexicon/i }))
    const indexBtn = screen
      .getAllByRole('button')
      .find((b) => b.textContent?.trim() === 'BibliothekeBooks')
    expect(indexBtn).toBeTruthy()
    fireEvent.click(indexBtn!)
    expect(screen.getByRole('dialog')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Close' }))
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('lexicon does not auto-advance on a timer', async () => {
    vi.useFakeTimers()
    try {
      localStorage.setItem('greekLexiconSeen', '1')
      await renderRouter('/settings')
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

  it('keeps the global header free of theme controls', async () => {
    await renderRouter('/')
    expect(screen.queryByRole('button', { name: /Switch to (light|dark) mode/i })).toBeNull()
  })

  it('PageTitle renders an h1 on section pages', async () => {
    await renderRouter('/books')
    expect(await screen.findByRole('heading', { level: 1 })).toBeTruthy()
  })

  it('renders NotFoundPage on unknown route', async () => {
    await renderRouter('/this-does-not-exist')
    expect(screen.getByText(/page not found/i)).toBeTruthy()
  })

  it('route switch renders new section title', async () => {
    await renderRouter('/')
    // Home section renders
    expect(await screen.findAllByText(/Home|Agora/i)).not.toHaveLength(0)
    // Navigate to /books by clicking the Books link
    const booksLink = screen.getAllByRole('link', { name: /Books|Bibliotheke/i })[0]!
    fireEvent.click(booksLink)
    await screen.findByText(/Start your reading list|Currently Reading/)
    expect(screen.getAllByText(/Books|Bibliotheke/i).length).toBeGreaterThan(0)
  })

  it('desktop indicator style contains no NaN', async () => {
    await renderRouter('/')
    // The indicator span is aria-hidden; query by its distinctive class
    const indicator = document.querySelector('[aria-hidden="true"].bg-accent') as HTMLElement | null
    if (indicator) {
      const transform = indicator.style.transform
      expect(transform).not.toMatch(/NaN/)
    }
  })

  it('gives main bottom dock clearance, safe-area inset, and 44px spaced dock links', async () => {
    await renderRouter('/')
    const main = screen.getByRole('main')
    expect(main.className).toContain('pb-32')
    expect(main.className).toContain('lg:pb-12')

    const nav = screen.getByRole('navigation', { name: 'Primary navigation' })
    expect(nav.className).toContain('env(safe-area-inset-bottom)')

    const list = within(nav).getByRole('list')
    expect(list.className).toContain('gap-2')

    for (const link of within(nav).getAllByRole('link')) {
      expect(link.className).toContain('min-h-11')
      expect(link.className).toContain('min-w-11')
    }
  })
})
