import type { ButtonHTMLAttributes } from 'react'
import { PressableScale } from './PressableScale'

type Variant = 'primary' | 'accent' | 'outline'

const variantClass: Record<Variant, string> = {
  primary: 'bg-fg text-bg',
  accent: 'bg-accent text-accent-fg',
  outline: 'border border-border-strong bg-transparent text-fg',
}

export function Button({
  variant = 'primary',
  className = '',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  const wrapperClass = className.includes('w-full')
    ? 'w-full'
    : className.includes('self-start')
      ? 'inline-flex self-start'
      : 'inline-flex'

  return (
    <PressableScale disabled={Boolean(props.disabled)} className={wrapperClass}>
      <button
        type="button"
        className={`inline-flex min-h-[44px] items-center justify-center rounded-full px-5 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus ${variantClass[variant]} ${className}`}
        {...props}
      />
    </PressableScale>
  )
}
