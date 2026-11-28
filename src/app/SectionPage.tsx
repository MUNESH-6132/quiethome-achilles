import { Link } from 'react-router'
import { Card } from '../shared/ui/Card'
import { StateView } from '../shared/ui/StateView'
import { Button } from '../shared/ui/Button'
import { useTheme } from './ThemeContext'
import { useLabelStyle } from './LabelStyleContext'
import { useLabel } from '../i18n/useLabel'
import type { LabelKey } from '../i18n/plain'

export function SectionPage({ titleKey }: { titleKey: LabelKey }) {
  const label = useLabel()
  return (
    <Card>
      <h1 className="text-fg text-xl font-medium mb-4">{label(titleKey)}</h1>
      <StateView state="empty" />
    </Card>
  )
}

export function SettingsPage() {
  const label = useLabel()
  const { theme, setTheme } = useTheme()
  const { labelStyle, setLabelStyle } = useLabelStyle()

  return (
    <Card>
      <h1 className="text-fg text-xl font-medium mb-4">{label('nav.settings')}</h1>
      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-2">
          <span className="text-muted text-sm">{label('settings.appearance')}</span>
          <Button
            variant="outline"
            onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
          >
            {theme === 'dark' ? label('theme.light') : label('theme.dark')}
          </Button>
        </div>
        <div className="flex flex-col gap-2">
          <span className="text-muted text-sm">{label('settings.labels')}</span>
          <Button
            variant="outline"
            onClick={() => setLabelStyle(labelStyle === 'plain' ? 'greek' : 'plain')}
          >
            {labelStyle === 'plain' ? label('label.greek') : label('label.plain')}
          </Button>
        </div>
      </div>
    </Card>
  )
}

export function NotFoundPage() {
  const label = useLabel()
  return (
    <Card>
      <p className="text-muted mb-4">{label('state.notfound')}</p>
      <Link
        to="/"
        className="inline-flex min-h-[44px] items-center text-fg underline underline-offset-2"
      >
        {label('action.back')}
      </Link>
    </Card>
  )
}
