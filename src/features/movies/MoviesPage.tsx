import { useEffect, useMemo, useState } from 'react'
import type { TitleRecord, TitlesRepo } from './titlesRepo'
import { createTitlesRepo } from './titlesRepo'
import { TitleDetailModal } from './TitleDetailModal'
import { AddMediaModal } from '../books/AddMediaModal'
import type { ReactNode } from 'react'
import { useAuthOptional } from '../../app/AuthContext'
import { useLabel } from '../../i18n/useLabel'
import { Button } from '../../shared/ui/Button'
import { PageTitle } from '../../shared/ui/PageTitle'
import { SegmentedControl } from '../../shared/ui/SegmentedControl'
import { StateView } from '../../shared/ui/StateView'

type Tab = 'watchlist' | 'watched' | 'all'

const tabOptions: { value: Tab; label: string }[] = [
  { value: 'watchlist', label: 'Watchlist' },
  { value: 'watched', label: 'Watched' },
  { value: 'all', label: 'All' },
]

export function useTitlesRepo(repoOverride?: TitlesRepo) {
  const auth = useAuthOptional()
  const userId = auth?.user?.id ?? auth?.demoUser?.id ?? 'demo-user'
  const mode = auth?.session ? 'authenticated' : 'demo'
  const repo = useMemo(
    () => repoOverride ?? createTitlesRepo({ mode, userId }),
    [repoOverride, mode, userId],
  )
  return { repo, userId }
}

function TitleCard({
  title,
  onOpen,
  children,
}: {
  title: TitleRecord
  onOpen: () => void
  children?: ReactNode
}) {
  const isShow = title.media_type === 'tv'

  return (
    <article className="flex flex-col gap-3 rounded-card border border-divider bg-surface p-4">
      <button
        type="button"
        onClick={onOpen}
        aria-label={`View ${title.title}`}
        className="flex min-h-[44px] flex-col items-start gap-2 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
      >
        <span className="font-medium text-fg">{title.title}</span>
        <span className="text-sm text-muted">
          {title.creator ?? 'Unknown creator'}
          {title.year != null ? `, ${title.year}` : ''}
        </span>
        {isShow ? (
          <span className="inline-flex items-center rounded-full border border-divider px-2 py-1 text-xs text-muted">
            S{title.season} E{title.episode}
          </span>
        ) : null}
        {title.status === 'watching' ? (
          <span className="text-xs text-muted">
            {isShow
              ? `Progress: Season ${title.season}, Episode ${title.episode}`
              : 'In progress'}
          </span>
        ) : null}
        {title.status === 'watched' ? (
          <span className="text-xs text-muted">Watched</span>
        ) : null}
      </button>
      {children ? <div>{children}</div> : null}
    </article>
  )
}

function TitleShelf({
  heading,
  titles,
  onOpen,
  action,
}: {
  heading: string
  titles: TitleRecord[]
  onOpen: (title: TitleRecord) => void
  action?: (title: TitleRecord) => ReactNode
}) {
  const headingId = `movie-shelf-${heading.toLowerCase().replace(/\s+/g, '-')}`

  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-3">
      <h2 id={headingId} className="text-xl font-semibold text-fg">
        {heading}
      </h2>
      {titles.length === 0 ? (
        <p className="text-sm text-muted">No titles on this shelf.</p>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {titles.map((title) => (
            <li key={title.id}>
              <TitleCard title={title} onOpen={() => onOpen(title)}>
                {action?.(title)}
              </TitleCard>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

export function MoviesPage({ repo: repoOverride }: { repo?: TitlesRepo }) {
  const label = useLabel()
  const { repo, userId } = useTitlesRepo(repoOverride)
  const [titles, setTitles] = useState<TitleRecord[] | null>(null)
  const [state, setState] = useState<'loading' | 'populated' | 'error'>('loading')
  const [tab, setTab] = useState<Tab>('watchlist')
  const [selected, setSelected] = useState<TitleRecord | null>(null)
  const [addOpen, setAddOpen] = useState(false)
  const [reloadKey, setReloadKey] = useState(0)
  const [message, setMessage] = useState('')

  useEffect(() => {
    let cancelled = false

    repo
      .list()
      .then((rows) => {
        if (cancelled) return
        setTitles(rows)
        setState('populated')
      })
      .catch(() => {
        if (!cancelled) setState('error')
      })

    return () => {
      cancelled = true
    }
  }, [repo, reloadKey])

  const allTitles = titles ?? []
  const watchlist = allTitles.filter((title) => title.status === 'watchlist')
  const watched = allTitles.filter((title) => title.status === 'watched')
  const watchlistMovies = watchlist.filter((title) => title.media_type === 'movie')
  const watchlistSeries = watchlist.filter((title) => title.media_type === 'tv')

  async function saveUpdate(title: TitleRecord, update: Partial<TitleRecord>) {
    const id = title.id

    try {
      const saved = await repo.updateTitle(id, update)
      if (!saved) throw new Error('Could not save changes.')
      const next = saved
      setTitles((previous) =>
        previous
          ? previous.map((title) => (title.id === id ? next : title))
          : previous,
      )
      setSelected((previous) =>
        previous && previous.id === id ? next : previous,
      )
      setMessage('Saved')
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Could not save changes.')
    }
  }

  async function handleUpdate(update: Partial<TitleRecord>) {
    if (selected) await saveUpdate(selected, update)
  }

  function handleAdded(title: TitleRecord) {
    setTitles((previous) => (previous ? [title, ...previous] : [title]))
    setState('populated')
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <PageTitle>{label('nav.screen')}</PageTitle>
        <Button
          variant="accent"
          className="min-h-[44px]"
          onClick={() => setAddOpen(true)}
        >
          + Add title
        </Button>
      </div>

      <p aria-live="polite" className="text-sm text-muted">
        {message}
      </p>

      {state === 'loading' ? <StateView state="loading" /> : null}

      {state === 'error' ? (
        <StateView
          state="error"
          onRetry={() => {
            setState('loading')
            setReloadKey((key) => key + 1)
          }}
        />
      ) : null}

      {state === 'populated' && allTitles.length === 0 ? (
        <div className="rounded-card border border-divider bg-surface p-8">
          <h2 className="text-xl font-semibold text-fg">
            Start your watchlist
          </h2>
          <p className="mt-2 max-w-prose text-sm text-muted">
            Add a movie or series to keep track of what you want to watch.
          </p>
          <Button
            variant="outline"
            className="mt-4 min-h-[44px]"
            onClick={() => setAddOpen(true)}
          >
            Add title
          </Button>
        </div>
      ) : null}

      {state === 'populated' && allTitles.length > 0 ? (
        <>
          <div className="overflow-x-auto pb-1">
            <SegmentedControl
              aria-label="Movies and series views"
              options={tabOptions}
              value={tab}
              onChange={setTab}
            />
          </div>

          <div className="flex flex-col gap-8">
            {tab === 'watchlist' ? (
              <>
                <TitleShelf
                  heading="Movies"
                  titles={watchlistMovies}
                  onOpen={setSelected}
                  action={(title) => (
                    <Button
                      variant="outline"
                      className="min-h-[44px]"
                      onClick={() => void saveUpdate(title, { status: 'watched' })}
                    >
                      Mark watched
                    </Button>
                  )}
                />
                <TitleShelf
                  heading="Series"
                  titles={watchlistSeries}
                  onOpen={setSelected}
                  action={(title) => (
                    <Button
                      variant="outline"
                      className="min-h-[44px]"
                      onClick={() => void saveUpdate(title, { status: 'watched' })}
                    >
                      Mark watched
                    </Button>
                  )}
                />
              </>
            ) : null}
            {tab === 'watched' ? (
              <TitleShelf
                heading="Watched"
                titles={watched}
                onOpen={setSelected}
              />
            ) : null}
            {tab === 'all' ? (
              <TitleShelf
                heading="All"
                titles={allTitles}
                onOpen={setSelected}
              />
            ) : null}
          </div>
        </>
      ) : null}

      <TitleDetailModal
        title={selected}
        open={selected !== null}
        onClose={() => setSelected(null)}
        onUpdate={handleUpdate}
      />

      <AddMediaModal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        titlesRepo={repo}
        userId={userId}
        kind="title"
        onTitleAdded={handleAdded}
      />
    </div>
  )
}
