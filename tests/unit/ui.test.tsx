import { describe, it, expect, vi, beforeEach } from 'vitest'
import type { ComponentProps } from 'react'
import { render, screen, fireEvent } from '@testing-library/react'
import { Button } from '../../src/shared/ui/Button'
import { Card } from '../../src/shared/ui/Card'
import { BrandMark } from '../../src/shared/ui/BrandMark'
import { PageTitle } from '../../src/shared/ui/PageTitle'
import { PressableScale } from '../../src/shared/ui/PressableScale'
import { SegmentedControl } from '../../src/shared/ui/SegmentedControl'
import { StateView } from '../../src/shared/ui/StateView'

const { reducedMotionMock, capturedDivProps } = vi.hoisted(() => ({
  reducedMotionMock: vi.fn(() => false),
  capturedDivProps: [] as Array<Record<string, unknown>>,
}))

vi.mock('motion/react', async (importOriginal) => {
  const actual = await importOriginal<typeof import('motion/react')>()
  const ActualDiv = actual.motion.div
  const WrappedDiv = (props: ComponentProps<typeof ActualDiv>) => {
    capturedDivProps.push(props as Record<string, unknown>)
    return <ActualDiv {...props} />
  }
  return {
    ...actual,
    useReducedMotion: () => reducedMotionMock(),
    motion: new Proxy(actual.motion, {
      get(target, prop, receiver) {
        if (prop === 'div') return WrappedDiv
        return Reflect.get(target, prop, receiver)
      },
    }),
  }
})

beforeEach(() => {
  reducedMotionMock.mockReturnValue(false)
  capturedDivProps.length = 0
})

describe('Button', () => {
  it('has a 44px minimum height', () => {
    const { container } = render(<Button>Click</Button>)
    const btn = container.querySelector('button')!
    expect(btn.className).toMatch(/min-h-\[44px\]/)
  })

  it('renders primary variant by default', () => {
    const { container } = render(<Button>Primary</Button>)
    expect(container.querySelector('button')!.className).toMatch(/bg-fg/)
  })

  it('renders accent variant', () => {
    const { container } = render(<Button variant="accent">Accent</Button>)
    expect(container.querySelector('button')!.className).toMatch(/bg-accent/)
  })

  it('outline uses border-border-strong', () => {
    const { container } = render(<Button variant="outline">Outline</Button>)
    expect(container.querySelector('button')!.className).toMatch(/border-border-strong/)
  })
})

describe('Card', () => {
  it('renders children', () => {
    render(<Card>content</Card>)
    expect(screen.getByText('content')).toBeTruthy()
  })

  it('uses border-divider', () => {
    const { container } = render(<Card>x</Card>)
    expect(container.firstElementChild!.className).toMatch(/border-divider/)
  })
})

describe('BrandMark', () => {
  it('renders the first letter larger in accent text', () => {
    render(<BrandMark />)
    expect(screen.getByText('A')).toHaveClass('text-accent-text', 'text-5xl')
  })
})

describe('PageTitle', () => {
  it('renders an h1', () => {
    render(<PageTitle>Section</PageTitle>)
    expect(screen.getByRole('heading', { level: 1 })).toBeTruthy()
  })

  it('applies font-display class', () => {
    const { container } = render(<PageTitle>Section</PageTitle>)
    expect(container.querySelector('h1')!.className).toMatch(/font-display/)
  })

  it('uses the 32px mobile display size', () => {
    const { container } = render(<PageTitle>Section</PageTitle>)
    expect(container.querySelector('h1')!.className).toMatch(/text-\[32px\]/)
  })

  it('does not uppercase', () => {
    const { container } = render(<PageTitle>hello world</PageTitle>)
    expect(container.querySelector('h1')!.className).not.toMatch(/uppercase/)
  })
})

describe('SegmentedControl', () => {
  it('renders a radiogroup', () => {
    render(
      <SegmentedControl
        aria-label="Colour"
        options={[
          { value: 'dark', label: 'Dark' },
          { value: 'light', label: 'Light' },
        ]}
        value="dark"
        onChange={() => undefined}
      />,
    )
    expect(screen.getByRole('radiogroup')).toBeTruthy()
  })

  it('renders options as radio buttons', () => {
    render(
      <SegmentedControl
        aria-label="Colour"
        options={[
          { value: 'dark', label: 'Dark' },
          { value: 'light', label: 'Light' },
        ]}
        value="dark"
        onChange={() => undefined}
      />,
    )
    expect(screen.getAllByRole('radio')).toHaveLength(2)
  })

  it('marks the selected option aria-checked true', () => {
    render(
      <SegmentedControl
        aria-label="Colour"
        options={[
          { value: 'dark', label: 'Dark' },
          { value: 'light', label: 'Light' },
        ]}
        value="dark"
        onChange={() => undefined}
      />,
    )
    const dark = screen.getByRole('radio', { name: 'Dark' })
    const light = screen.getByRole('radio', { name: 'Light' })
    expect(dark.getAttribute('aria-checked')).toBe('true')
    expect(light.getAttribute('aria-checked')).toBe('false')
  })

  it('calls onChange when an option is clicked', () => {
    let current = 'dark'
    render(
      <SegmentedControl
        aria-label="Colour"
        options={[
          { value: 'dark', label: 'Dark' },
          { value: 'light', label: 'Light' },
        ]}
        value={current}
        onChange={(v) => { current = v }}
      />,
    )
    fireEvent.click(screen.getByRole('radio', { name: 'Light' }))
    expect(current).toBe('light')
  })

  it('min-h-[44px] on each option', () => {
    const { container } = render(
      <SegmentedControl
        aria-label="Colour"
        options={[
          { value: 'dark', label: 'Dark' },
          { value: 'light', label: 'Light' },
        ]}
        value="dark"
        onChange={() => undefined}
      />,
    )
    const buttons = container.querySelectorAll('button')
    buttons.forEach((btn) => {
      expect(btn.className).toMatch(/min-h-\[44px\]/)
    })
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
    const user = (await import('@testing-library/user-event')).default
    await user.click(screen.getByRole('button', { name: 'Retry' }))
    expect(onRetry).toHaveBeenCalledTimes(1)
  })
})

describe('PressableScale', () => {
  it('renders children and applies spring hover/tap scale when motion is allowed', () => {
    reducedMotionMock.mockReturnValue(false)
    render(
      <PressableScale>
        <span>Press me</span>
      </PressableScale>,
    )

    expect(screen.getByText('Press me')).toBeInTheDocument()
    const props = capturedDivProps.at(-1)
    expect(props?.whileHover).toEqual({ scale: 1.01 })
    expect(props?.whileTap).toEqual({ scale: 0.97 })
    expect(props?.transition).toEqual({ type: 'spring', stiffness: 400, damping: 25 })
  })

  it('disables scale animations when useReducedMotion returns true', () => {
    reducedMotionMock.mockReturnValue(true)
    render(
      <PressableScale>
        <span>Still element</span>
      </PressableScale>,
    )

    expect(screen.getByText('Still element')).toBeInTheDocument()
    const props = capturedDivProps.at(-1)
    expect(props?.whileHover).toBeUndefined()
    expect(props?.whileTap).toBeUndefined()
    expect(props?.transition).toEqual({ duration: 0 })
  })
})