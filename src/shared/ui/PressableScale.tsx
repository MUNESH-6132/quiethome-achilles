import type { ReactNode } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import type { HTMLMotionProps } from 'motion/react'

type PressableScaleProps = Omit<HTMLMotionProps<'div'>, 'children'> & {
  children: ReactNode
  disabled?: boolean
}

export function PressableScale({
  children,
  disabled = false,
  className = '',
  ...props
}: PressableScaleProps) {
  const reducedMotion = useReducedMotion() ?? false
  const disableScale = reducedMotion || disabled

  return (
    <motion.div
      whileHover={disableScale ? undefined : { scale: 1.01 }}
      whileTap={disableScale ? undefined : { scale: 0.97 }}
      transition={
        disableScale
          ? { duration: 0 }
          : { type: 'spring', stiffness: 400, damping: 25 }
      }
      className={className}
      {...props}
    >
      {children}
    </motion.div>
  )
}
