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
    <div className="max-w-[440px] w-full mx-auto p-10 bg-surface border border-border-strong rounded-3xl flex flex-col items-center">
      <BrandMark />
      <div className="mt-4 text-center">
        <PageTitle>{title}</PageTitle>
      </div>
      {subtitle ? <p className="mt-2 text-center text-sm text-muted">{subtitle}</p> : null}
      <div className="mt-6 w-full">{children}</div>
    </div>
  )
}
