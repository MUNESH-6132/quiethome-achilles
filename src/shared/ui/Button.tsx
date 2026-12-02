import type { ButtonHTMLAttributes } from 'react'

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
  return (
    <button
      type="button"
      className={`inline-flex min-h-[44px] items-center justify-center rounded-full px-5 text-sm font-medium active:scale-[0.98] transition-transform duration-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus ${variantClass[variant]} ${className}`}
      {...props}
    />
  )
}
