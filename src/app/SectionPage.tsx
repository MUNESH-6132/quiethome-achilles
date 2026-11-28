import { Link } from 'react-router'
import { Card } from '../shared/ui/Card'
import { StateView } from '../shared/ui/StateView'
import { PageTitle } from '../shared/ui/PageTitle'
import { SegmentedControl } from '../shared/ui/SegmentedControl'
import { Button } from '../shared/ui/Button'
import { useTheme } from './ThemeContext'
import { useLabelStyle } from './LabelStyleContext'
import { useLabel } from '../i18n/useLabel'
import type { LabelKey } from '../i18n/plain'

export function SectionPage({ titleKey }: { titleKey: LabelKey }) {
  const label = useLabel()
  return (
    <Card>
      <PageTitle>{label(titleKey)}</PageTitle>
      <StateView state="empty" />
    </Card>
  )
}

export function SettingsPage() {
  const label = useLabel()
  const { theme, setTheme } = useTheme()
  const { labelStyle, setLabelStyle } = useLabelStyle()
  const { openLexicon } = useLabelStyle()

  return (
    <div className="flex flex-col gap-6">
      <PageTitle>{label('nav.settings')}</PageTitle>
      <Card>
        <h2 className="text-xl font-semibold text-fg mb-4">
          {label('settings.appearance')}
        </h2>
        <SegmentedControl
          aria-label={label('settings.appearance')}
          options={[
            { value: 'dark', label: label('theme.dark') },
            { value: 'light', label: label('theme.light') },
          ]}
          value={theme}
          onChange={setTheme}
        />
      </Card>
      <Card>
        <h2 className="text-xl font-semibold text-fg mb-4">
          {label('settings.labels')}
        </h2>
        <SegmentedControl
          aria-label={label('settings.labels')}
          options={[
            { value: 'plain', label: label('label.plain') },
            { value: 'greek', label: label('label.greek') },
          ]}
          value={labelStyle}
          onChange={setLabelStyle}
        />
        <p className="mt-4 text-sm text-muted">{label('settings.preview')}</p>
        <div className="mt-4">
          <Button variant="outline" onClick={openLexicon}>
            {label('settings.lexicon')}
          </Button>
        </div>
      </Card>
      <Card>
        <h2 className="text-xl font-semibold text-fg mb-2">
          {label('settings.account')}
        </h2>
        <p className="text-sm text-muted">{label('settings.planned')}</p>
      </Card>
      <Card>
        <h2 className="text-xl font-semibold text-fg mb-2">
          {label('settings.focus')}
        </h2>
        <p className="text-sm text-muted">{label('settings.planned')}</p>
      </Card>
      <Card>
        <h2 className="text-xl font-semibold text-fg mb-2">
          {label('settings.privacy')}
        </h2>
        <p className="text-sm text-muted">{label('settings.planned')}</p>
      </Card>
      <Card>
        <h2 className="text-xl font-semibold text-fg mb-2">
          {label('settings.data')}
        </h2>
        <p className="text-sm text-muted">{label('settings.planned')}</p>
      </Card>
      <Card>
        <h2 className="text-xl font-semibold text-fg mb-2">
          {label('settings.about')}
        </h2>
        <p className="text-sm text-muted">{label('settings.planned')}</p>
      </Card>
    </div>
  )
}

export function NotFoundPage() {
  const label = useLabel()
  return (
    <Card>
      <PageTitle>{label('state.notfound')}</PageTitle>
      <Link
        to="/"
        className="inline-flex min-h-[44px] items-center text-fg underline underline-offset-2"
      >
        {label('action.back')}
      </Link>
    </Card>
  )
}