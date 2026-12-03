import type { ReactNode } from 'react'
import { BrandMark } from '../../shared/ui/BrandMark'
import { PageTitle } from '../../shared/ui/PageTitle'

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
    <div className="mx-auto flex w-full max-w-[440px] flex-col items-center rounded-card border border-border-strong bg-surface p-8 md:p-10">
      <BrandMark />
      <div className="mt-4 text-center">
        <PageTitle>{title}</PageTitle>
      </div>
      {subtitle ? <p className="mt-2 text-center text-sm text-muted">{subtitle}</p> : null}
      <div className="mt-6 w-full">{children}</div>
    </div>
  )
}
