import { useEffect, useMemo, useState } from 'react'
import type { TitleRecord, TitlesRepo } from './titlesRepo'
import { createTitlesRepo } from './titlesRepo'
import { TitleDetailModal } from './TitleDetailModal'
import { AddMediaModal } from '../books/AddMediaModal'
import { useAuthOptional } from '../../app/AuthContext'
import { useLabel } from '../../i18n/useLabel'
import { Button } from '../../shared/ui/Button'
import { PageTitle } from '../../shared/ui/PageTitle'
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

function WatchlistCard({
  title,
  onOpen,
  onMarkWatched,
}: {
  title: TitleRecord
  onOpen: () => void
  onMarkWatched: () => void
}) {
  const isShow = title.media_type === 'tv'

  return (
    <article className="flex h-full flex-col gap-3 rounded-card border border-divider bg-surface p-3 lg:p-4">
      <button
        type="button"
        onClick={onOpen}
        aria-label={`View ${title.title}`}
        className="flex min-h-[44px] min-w-0 flex-1 flex-col items-start gap-3 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
      >
        <span
          aria-hidden="true"
          className="flex aspect-[2/3] w-full items-center justify-center rounded border border-divider bg-surface-raised text-2xl text-muted"
        >
          {title.title.slice(0, 1).toUpperCase()}
        </span>
        <span className="text-sm font-semibold text-fg">{title.title}</span>
        <span className="text-xs tabular-nums text-muted">
          {isShow
            ? `Season ${title.season}, ${title.episode} episodes`
            : title.year ?? 'Year not set'}
        </span>
        {title.creator ? <span className="text-xs text-muted">{title.creator}</span> : null}
      </button>
      <footer className="border-t border-divider pt-2">
        <Button
          variant="outline"
          className="min-h-[44px]"
          onClick={onMarkWatched}
        >
          Mark watched
        </Button>
      </footer>
    </article>
  )
}

function WatchlistShelf({
  heading,
  titles,
  onOpen,
  onMarkWatched,
}: {
  heading: string
  titles: TitleRecord[]
  onOpen: (title: TitleRecord) => void
  onMarkWatched: (title: TitleRecord) => void
}) {
  const headingId = `movie-shelf-${heading.toLowerCase().replace(/\s+/g, '-')}`

  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-3">
      <h2 id={headingId} className="text-xl font-semibold text-fg">
        {heading}
      </h2>
      {titles.length === 0 ? (
        <p className="text-sm text-muted">No {heading.toLowerCase()} on your watchlist.</p>
      ) : (
        <ul className="grid grid-cols-2 items-stretch gap-3 lg:grid-cols-3 lg:gap-4">
          {titles.map((title) => (
            <li key={title.id}>
              <WatchlistCard
                title={title}
                onOpen={() => onOpen(title)}
                onMarkWatched={() => onMarkWatched(title)}
              />
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

function TitleRows({
  heading,
  titles,
  onOpen,
}: {
  heading: string
  titles: TitleRecord[]
  onOpen: (title: TitleRecord) => void
}) {
  return (
    <section aria-labelledby={`movie-shelf-${heading.toLowerCase()}`} className="flex flex-col gap-3">
      <h2 id={`movie-shelf-${heading.toLowerCase()}`} className="text-xl font-semibold text-fg">
        {heading}
      </h2>
      {titles.length === 0 ? (
        <p className="text-sm text-muted">
          {heading === 'Watched' ? 'No watched titles yet.' : 'No titles to show.'}
        </p>
      ) : (
        <ul className="divide-y divide-divider overflow-hidden rounded-card border border-divider bg-surface">
          {titles.map((title) => (
            <li
              key={title.id}
              className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 lg:px-6"
            >
              <button
                type="button"
                onClick={() => onOpen(title)}
                className="flex min-h-[44px] min-w-0 flex-col items-start justify-center text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
              >
                <span className="font-semibold text-fg">{title.title}</span>
                <span className="text-xs text-muted">
                  {title.media_type === 'tv' ? 'Series' : 'Movie'}
                  {title.creator ? `, ${title.creator}` : ''}
                  {heading === 'All' ? `, ${title.status}` : ''}
                </span>
              </button>
              <span className="text-xs tabular-nums text-muted">
                {title.year ?? (title.media_type === 'tv' ? `Season ${title.season}` : '')}
              </span>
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
  const [state, setState] = useState<'loading' | 'empty' | 'populated' | 'error'>('loading')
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
        setState(rows.length === 0 ? 'empty' : 'populated')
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

  const showContent = state === 'empty' || state === 'populated'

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

      {state === 'empty' ? (
        <div className="rounded-card border border-divider bg-surface p-8">
          <h2 className="text-xl font-semibold text-fg">
            Start your watchlist
          </h2>
          <p className="mt-2 max-w-prose text-sm text-muted">
            Add a movie or series to keep track of what you want to watch.
          </p>
        </div>
      ) : null}

      {showContent ? (
        <div className="flex flex-col gap-6">
          <div
            role="tablist"
            aria-label="Movies and Series filter"
            className="grid grid-cols-3 border-b border-divider"
          >
            {tabOptions.map((option) => (
              <button
                key={option.value}
                type="button"
                role="tab"
                aria-selected={tab === option.value}
                aria-controls={`panel-${option.value}`}
                className={`min-h-[44px] border-b-2 px-4 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus ${
                  tab === option.value
                    ? 'border-fg text-fg'
                    : 'border-transparent text-muted hover:text-fg'
                }`}
                onClick={() => setTab(option.value)}
              >
                {option.label}
              </button>
            ))}
          </div>

          {tab === 'watchlist' ? (
            <div id="panel-watchlist" role="tabpanel" aria-label="Watchlist" className="flex flex-col gap-8">
              <WatchlistShelf
                heading="Movies"
                titles={watchlistMovies}
                onOpen={setSelected}
                onMarkWatched={(title) => void saveUpdate(title, { status: 'watched' })}
              />
              <WatchlistShelf
                heading="Series"
                titles={watchlistSeries}
                onOpen={setSelected}
                onMarkWatched={(title) => void saveUpdate(title, { status: 'watched' })}
              />
            </div>
          ) : null}
          {tab === 'watched' ? (
            <div id="panel-watched" role="tabpanel" aria-label="Watched">
              <TitleRows heading="Watched" titles={watched} onOpen={setSelected} />
            </div>
          ) : null}
          {tab === 'all' ? (
            <div id="panel-all" role="tabpanel" aria-label="All">
              <TitleRows heading="All" titles={allTitles} onOpen={setSelected} />
            </div>
          ) : null}
        </div>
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
