import { describe, it, expect } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { ThemeProvider } from '../../src/app/ThemeContext'
import { LabelStyleProvider } from '../../src/app/LabelStyleContext'
import { routes } from '../../src/app/router'

function renderRouter(initialEntry = '/') {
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
  it('renders Release 1 nav links', () => {
    renderRouter('/')
    expect(screen.getAllByRole('link', { name: /Home|Agora/i }).length).toBeGreaterThan(0)
    expect(screen.getAllByRole('link', { name: /Books|Bibliotheke/i }).length).toBeGreaterThan(0)
    expect(screen.getAllByRole('link', { name: /Movies|Theatron/i }).length).toBeGreaterThan(0)
    expect(screen.getAllByRole('link', { name: /Journal|Hypomnemata/i }).length).toBeGreaterThan(0)
    expect(screen.getAllByRole('link', { name: /Habits|Askesis/i }).length).toBeGreaterThan(0)
    expect(screen.getAllByRole('link', { name: /Focus|Kairos/i }).length).toBeGreaterThan(0)
    expect(screen.getAllByRole('link', { name: /Letters|Epistole/i }).length).toBeGreaterThan(0)
    expect(screen.getAllByRole('link', { name: /Settings|Oikos/i }).length).toBeGreaterThan(0)
  })

  it('Friends and Timeline links are absent', () => {
    renderRouter('/')
    expect(screen.queryByRole('link', { name: /Friends|Philia/i })).toBeNull()
    expect(screen.queryByRole('link', { name: /Timeline|Chronos/i })).toBeNull()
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

  it('reopen button opens the lexicon', () => {
    localStorage.setItem('greekLexiconSeen', '1')
    renderRouter('/settings')
    const reopenBtn = screen.getByRole('button', { name: /View Greek Lexicon/i })
    fireEvent.click(reopenBtn)
    expect(screen.getByRole('dialog')).toBeTruthy()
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
