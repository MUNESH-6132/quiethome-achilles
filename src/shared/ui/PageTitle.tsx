import type { ReactNode } from 'react'

export function PageTitle({ children }: { children: ReactNode }) {
  return (
    <h1 className="font-display text-[40px] md:text-[56px] leading-none tracking-[0.02em] text-fg">
      {children}
    </h1>
  )
}