import { useEffect, useMemo, useState } from 'react'
import type { TitleRecord, TitlesRepo } from './titlesRepo'
import { createTitlesRepo } from './titlesRepo'
import { TitleDetailModal } from './TitleDetailModal'
import { AddMediaModal } from '../books/AddMediaModal'
import { useAuthOptional } from '../../app/AuthContext'
import { useLabel } from '../../i18n/useLabel'
import { Button } from '../../shared/ui/Button'
import { PageTitle } from '../../shared/ui/PageTitle'
import { SegmentedControl } from '../../shared/ui/SegmentedControl'
import { StateView } from '../../shared/ui/StateView'

type Filter = 'all' | 'watchlist' | 'watching' | 'watched'

const filterOptions: { value: Filter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'watchlist', label: 'Watchlist' },
  { value: 'watching', label: 'Watching' },
  { value: 'watched', label: 'Watched' },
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
}: {
  title: TitleRecord
  onOpen: () => void
}) {
  const isShow = title.media_type === 'tv'

  return (
    <button
      type="button"
      onClick={onOpen}
      className="flex min-h-[44px] w-full flex-col items-start gap-2 rounded-card border border-divider bg-surface p-4 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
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
  )
}

function TitleShelf({
  heading,
  titles,
  onOpen,
}: {
  heading: string
  titles: TitleRecord[]
  onOpen: (title: TitleRecord) => void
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
              <TitleCard title={title} onOpen={() => onOpen(title)} />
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
  const [filter, setFilter] = useState<Filter>('all')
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
  const watching = allTitles.filter((title) => title.status === 'watching')
  const watchlist = allTitles.filter((title) => title.status === 'watchlist')
  const watched = allTitles.filter((title) => title.status === 'watched')

  async function handleUpdate(update: Partial<TitleRecord>) {
    if (!selected) return
    const id = selected.id

    try {
      const saved = await repo.updateTitle(id, update)
      const next = saved ?? { ...selected, ...update }
      setTitles((previous) =>
        previous
          ? previous.map((title) => (title.id === id ? next : title))
          : previous,
      )
      setSelected((previous) =>
        previous && previous.id === id ? next : previous,
      )
      setMessage('Saved')
    } catch {
      setMessage('Could not save changes.')
    }
  }

  function handleAdded(title: TitleRecord) {
    setTitles((previous) => (previous ? [title, ...previous] : [title]))
    setState('populated')
  }

  const showWatching = filter === 'all' || filter === 'watching'
  const showWatchlist = filter === 'all' || filter === 'watchlist'
  const showWatched = filter === 'all' || filter === 'watched'

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <PageTitle>{label('nav.screen')}</PageTitle>
        <Button onClick={() => setAddOpen(true)}>+ Add Title</Button>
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
            Your Visual Archive is Vacant
          </h2>
          <p className="mt-2 max-w-prose text-sm text-muted">
            Begin with one film or series. The shelf will keep what you give your
            attention.
          </p>
          <Button className="mt-4" onClick={() => setAddOpen(true)}>
            Add a title
          </Button>
        </div>
      ) : null}

      {state === 'populated' && allTitles.length > 0 ? (
        <>
          <div className="overflow-x-auto pb-1">
            <SegmentedControl
              aria-label="Filter movies and shows"
              options={filterOptions}
              value={filter}
              onChange={setFilter}
            />
          </div>

          <div className="flex flex-col gap-8">
            {showWatching ? (
              <TitleShelf
                heading="Currently Watching"
                titles={watching}
                onOpen={setSelected}
              />
            ) : null}
            {showWatchlist ? (
              <TitleShelf
                heading="Watchlist"
                titles={watchlist}
                onOpen={setSelected}
              />
            ) : null}
            {showWatched ? (
              <TitleShelf
                heading="Watched"
                titles={watched}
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
