import type { ReactNode } from 'react'
import { BrandMark } from '../../shared/ui/BrandMark'

export function AuthCard({
  title,
  subtitle,
  children,
}: {
  title: string
  subtitle?: string
  children: ReactNode
}) {
  return (
    <div className="mx-auto flex w-full max-w-md flex-col items-center rounded-3xl border border-divider bg-surface p-8">
      <BrandMark />
      <h1 className="mt-4 text-center font-sans text-[40px] font-semibold leading-tight tracking-tight text-fg md:text-[56px]">
        {title}
      </h1>
      {subtitle ? <p className="mt-2 text-center text-sm text-muted">{subtitle}</p> : null}
      <div className="mt-6 w-full">{children}</div>
    </div>
  )
}
