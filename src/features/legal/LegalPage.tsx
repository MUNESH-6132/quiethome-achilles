import { Link } from 'react-router'
import { Card } from '../../shared/ui/Card'
import { PageTitle } from '../../shared/ui/PageTitle'
import { useLabel } from '../../i18n/useLabel'

export function LegalPage({ kind }: { kind: 'privacy' | 'terms' }) {
  const label = useLabel()
  const title = kind === 'privacy' ? label('legal.privacyTitle') : label('legal.termsTitle')
  const body = kind === 'privacy' ? label('legal.privacyBody') : label('legal.termsBody')

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-6 px-4 py-8">
      <PageTitle>{title}</PageTitle>
      <Card>
        <p className="text-sm text-fg">{body}</p>
      </Card>
      <Link
        to="/login"
        className="inline-flex min-h-[44px] w-fit items-center justify-center rounded-full border border-border-strong px-5 text-sm font-medium text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
      >
        {label('auth.signin')}
      </Link>
    </div>
  )
}
