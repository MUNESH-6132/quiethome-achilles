import type { ReactNode } from 'react'
import { plain } from '../../i18n/plain'
import { Button } from './Button'

type State = 'populated' | 'loading' | 'empty' | 'error'

export function StateView({
  state,
  children,
  onRetry,
}: {
  state: State
  children?: ReactNode
  onRetry?: () => void
}) {
  if (state === 'populated') {
    return <>{children}</>
  }

  if (state === 'loading') {
    return <p className="text-muted">{plain['state.loading']}</p>
  }

  if (state === 'empty') {
    return <p className="text-muted">{plain['state.empty']}</p>
  }

  return (
    <div className="flex flex-col items-start gap-3">
      <p className="text-muted">{plain['state.error']}</p>
      {onRetry ? (
        <Button variant="outline" onClick={onRetry}>
          {plain['action.retry']}
        </Button>
      ) : null}
    </div>
  )
}