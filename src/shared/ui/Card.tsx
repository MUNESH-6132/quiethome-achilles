import type { HTMLAttributes } from 'react'

export function Card({ className = '', ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={`rounded-card border border-divider bg-surface p-5 shadow-card transition-colors duration-150 ease-out hover:border-border-strong ${className}`}
      {...props}
    />
  )
}
