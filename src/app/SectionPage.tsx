import { Link } from 'react-router'
import { Card } from '../shared/ui/Card'
import { PageTitle } from '../shared/ui/PageTitle'
import { SegmentedControl } from '../shared/ui/SegmentedControl'
import { Button } from '../shared/ui/Button'
import { useTheme } from './ThemeContext'
import { useLabelStyle } from './LabelStyleContext'
import { useLabel } from '../i18n/useLabel'
import type { LabelKey } from '../i18n/plain'

const sectionPurpose: Partial<Record<LabelKey, string>> = {
  'nav.home': 'The activity spine. Every entry you record gathers here as a quiet record of the day.',
  'nav.books': 'Your shelves, read and unread, kept in order and open to reflection.',
  'nav.screen': 'What you watched and why, gathered as a record of attention.',
  'nav.journal': 'Private notes to yourself, written without an audience.',
  'nav.habits': 'Small daily acts, tracked until they stop needing will.',
  'nav.focus': 'Time given its whole attention, one session at a time.',
  'nav.letters': 'Words for one reader, sent or held back.',
}

export function SectionPage({ titleKey }: { titleKey: LabelKey }) {
  const label = useLabel()
  const purpose = sectionPurpose[titleKey]

  return (
    <div className="flex flex-col gap-4">
      <PageTitle>{label(titleKey)}</PageTitle>
      <p className="max-w-prose text-sm text-muted">
        {purpose ?? 'This section is being prepared.'}
      </p>
      <p className="flex items-center gap-2 text-xs text-muted">
        <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-divider" />
        Arriving in Phase M4 and M5
      </p>
    </div>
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
          {label('settings.whatsnew')}
        </h2>
        <Link
          to="/whats-new"
          className="inline-flex min-h-[44px] items-center text-fg underline underline-offset-2"
        >
          See all updates
        </Link>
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