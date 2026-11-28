import { describe, it, expect } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { ThemeProvider } from '../../src/app/ThemeContext'
import { LabelStyleProvider } from '../../src/app/LabelStyleContext'
import { routes } from '../../src/app/router'

function renderRouter(initialEntry = '/') {
  const memRouter = createMemoryRouter(routes, { initialEntries: [initialEntry] })
  return render(
    <ThemeProvider>
      <LabelStyleProvider>
        <RouterProvider router={memRouter} />
      </LabelStyleProvider>
    </ThemeProvider>
  )
}

describe('AppShell navigation', () => {
  it('renders Release 1 nav links', () => {
    renderRouter('/')
    // Desktop nav links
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
    // Default is dark (set by ThemeProvider)
    const toggleBtn = screen.getAllByRole('button', { name: /Light|Dark/i })[0]!
    expect(document.documentElement.dataset.theme).toBe('dark')
    fireEvent.click(toggleBtn)
    expect(document.documentElement.dataset.theme).toBe('light')
    // Toggle back
    fireEvent.click(toggleBtn)
    expect(document.documentElement.dataset.theme).toBe('dark')
  })

  it('LabelStyle toggle switches Home label to Agora (greek)', () => {
    renderRouter('/')
    // Find the label toggle button — it shows the target style label
    const labelToggle = screen.getAllByRole('button', { name: /Greek|Plain/i })[0]!
    // Before toggle: plain labels visible
    expect(screen.getAllByText('Home').length).toBeGreaterThan(0)
    fireEvent.click(labelToggle)
    // After toggle: greek label visible
    expect(screen.getAllByText('Agora').length).toBeGreaterThan(0)
  })

  it('renders NotFoundPage on unknown route', () => {
    renderRouter('/this-does-not-exist')
    expect(screen.getByText(/page not found/i)).toBeTruthy()
  })
})
