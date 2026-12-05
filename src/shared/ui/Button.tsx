import { motion, useReducedMotion } from 'motion/react'
import type { HTMLMotionProps } from 'motion/react'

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
}: HTMLMotionProps<'button'> & { variant?: Variant }) {
  const reducedMotion = useReducedMotion() ?? false

  return (
    <motion.button
      type="button"
      whileHover={variant !== 'outline' && !reducedMotion ? { y: -2 } : undefined}
      whileTap={reducedMotion ? undefined : { scale: 0.98 }}
      transition={{ type: 'spring', stiffness: 400, damping: 30 }}
      className={`inline-flex min-h-[44px] items-center justify-center rounded-full px-5 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus ${variantClass[variant]} ${className}`}
      {...props}
    />
  )
}
