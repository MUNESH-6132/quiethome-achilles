import { CHANGELOG } from '../../content/changelog'
import { Card } from '../../shared/ui/Card'
import { PageTitle } from '../../shared/ui/PageTitle'
import { useLabel } from '../../i18n/useLabel'

const comingNext = [
  'Books with status shelves, progress, and Open Library search.',
  'Movies and shows with season and episode progress.',
  'Habits with streaks, schedules, and a daily heatmap.',
]

export function UpdatesPage() {
  const label = useLabel()

  return (
    <div className="flex flex-col gap-6">
      <PageTitle>{label('settings.whatsnew')}</PageTitle>
      <p className="max-w-prose text-sm text-muted">
        A short record of what changed and what is next.
      </p>

      {CHANGELOG.map((entry) => (
        <Card key={entry.version}>
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-xl font-semibold text-fg">{entry.title}</h2>
            <p className="text-xs text-muted">
              v{entry.version} · {entry.date}
            </p>
          </div>
          <ul className="mt-3 flex flex-col gap-2">
            {entry.items.map((item) => (
              <li key={item.text} className="text-sm text-muted">
                <span className="text-xs uppercase tracking-wide text-accent-text">
                  {item.kind}
                </span>{' '}
                {item.text}
              </li>
            ))}
          </ul>
        </Card>
      ))}

      <Card>
        <h2 className="text-xl font-semibold text-fg">Coming next</h2>
        <ul className="mt-3 flex flex-col gap-2">
          {comingNext.map((item) => (
            <li key={item} className="text-sm text-muted">
              {item}
            </li>
          ))}
        </ul>
      </Card>

      <Card>
        <h2 className="text-xl font-semibold text-fg">Feedback</h2>
        <p className="mt-2 text-sm text-muted">
          A feedback contact will be added here before the public beta.
        </p>
      </Card>
    </div>
  )
}
