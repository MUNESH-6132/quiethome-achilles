import { describe, it, expect, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ThemeProvider, useTheme } from '../../src/app/ThemeContext'
import {
  LabelStyleProvider,
  useLabelStyle,
} from '../../src/app/LabelStyleContext'

function Probe() {
  const { theme, setTheme } = useTheme()
  const { labelStyle, setLabelStyle } = useLabelStyle()

  return (
    <div>
      <span data-testid="theme">{theme}</span>
      <span data-testid="label-style">{labelStyle}</span>
      <button type="button" onClick={() => setTheme('light')}>
        light
      </button>
      <button type="button" onClick={() => setLabelStyle('greek')}>
        greek
      </button>
    </div>
  )
}

function renderProbe() {
  return render(
    <ThemeProvider>
      <LabelStyleProvider>
        <Probe />
      </LabelStyleProvider>
    </ThemeProvider>,
  )
}

describe('theme and label style contexts', () => {
  beforeEach(() => {
    localStorage.clear()
    document.documentElement.dataset.theme = ''
  })

  it('defaults to dark and plain', () => {
    renderProbe()

    expect(screen.getByTestId('theme').textContent).toBe('dark')
    expect(screen.getByTestId('label-style').textContent).toBe('plain')
  })

  it('applies data-theme and persists the theme', async () => {
    renderProbe()

    await userEvent.click(screen.getByRole('button', { name: 'light' }))

    expect(document.documentElement.dataset.theme).toBe('light')
    expect(localStorage.getItem('theme')).toBe('light')
  })

  it('persists the label style', async () => {
    renderProbe()

    await userEvent.click(screen.getByRole('button', { name: 'greek' }))

    expect(localStorage.getItem('labelStyle')).toBe('greek')
  })

  it('reads a stored light theme on first render', () => {
    localStorage.setItem('theme', 'light')

    renderProbe()

    expect(screen.getByTestId('theme').textContent).toBe('light')
  })
})