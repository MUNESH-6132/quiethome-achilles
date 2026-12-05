import type { ReactNode } from 'react'

export function PageTitle({ children }: { children: ReactNode }) {
  return (
    <h1 className="font-display text-[32px] leading-[34px] tracking-[0.5px] text-fg md:text-[56px] md:leading-[58px] md:tracking-[0.75px]">
      {children}
    </h1>
  )
}