import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { BrandMark, Button, Card, StateView } from '../../src/shared/ui'

describe('Button', () => {
  it('has a 44px minimum height', () => {
    render(<Button>Go</Button>)

    expect(screen.getByRole('button', { name: 'Go' })).toHaveClass(
      'min-h-[44px]',
    )
  })

  it('uses the accent fill and accent foreground', () => {
    render(<Button variant="accent">Go</Button>)

    expect(screen.getByRole('button', { name: 'Go' })).toHaveClass(
      'bg-accent',
      'text-accent-fg',
    )
  })

  it('uses the outline border', () => {
    render(<Button variant="outline">Go</Button>)

    expect(screen.getByRole('button', { name: 'Go' })).toHaveClass(
      'border-border',
    )
  })
})

describe('Card', () => {
  it('uses the surface and border tokens', () => {
    render(<Card>Body</Card>)

    expect(screen.getByText('Body')).toHaveClass(
      'bg-surface',
      'border-border',
      'rounded-card',
    )
  })
})

describe('BrandMark', () => {
  it('renders the first letter larger in accent text', () => {
    render(<BrandMark />)

    expect(screen.getByText('A')).toHaveClass('text-accent-text', 'text-4xl')
  })
})

describe('StateView', () => {
  it('renders children when populated', () => {
    render(<StateView state="populated">Content</StateView>)

    expect(screen.getByText('Content')).toBeInTheDocument()
  })

  it('shows the loading label', () => {
    render(<StateView state="loading" />)

    expect(screen.getByText('Loading')).toBeInTheDocument()
  })

  it('shows the empty label', () => {
    render(<StateView state="empty" />)

    expect(screen.getByText('Nothing here yet')).toBeInTheDocument()
  })

  it('shows the error label and calls retry', async () => {
    const onRetry = vi.fn()
    render(<StateView state="error" onRetry={onRetry} />)

    await userEvent.click(screen.getByRole('button', { name: 'Retry' }))

    expect(onRetry).toHaveBeenCalledTimes(1)
  })
})