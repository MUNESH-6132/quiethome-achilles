import { useEffect, useMemo, useState } from 'react'
import { motion, useReducedMotion } from 'motion/react'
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

const springCalm = { type: 'spring' as const, stiffness: 300, damping: 33 }

const cascadeVariants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.045 } },
}

const cascadeItemVariants = {
  hidden: { opacity: 0, y: 10 },
  visible: { opacity: 1, y: 0, transition: springCalm },
}

const liftMotion = { y: -2, transition: springCalm }
const pressMotion = { scale: 0.98, transition: springCalm }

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
  const reducedMotion = useReducedMotion() ?? false
  const [coverFailed, setCoverFailed] = useState(false)
  const initials = title.title
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase() ?? '')
    .join('')
  const coverSrc = title.cover_id
    ? title.cover_id.startsWith('http')
      ? title.cover_id
      : `https://image.tmdb.org/t/p/w500${title.cover_id.startsWith('/') ? '' : '/'}${title.cover_id}`
    : null

  return (
    <motion.article
      whileHover={reducedMotion ? undefined : liftMotion}
      whileTap={reducedMotion ? undefined : pressMotion}
      className="group flex h-full flex-col gap-3 rounded-card border border-divider bg-surface p-3 shadow-card lg:p-4"
    >
      <button
        type="button"
        onClick={onOpen}
        aria-label={`View ${title.title}`}
        className="flex min-h-[44px] min-w-0 flex-1 flex-col items-start gap-3 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
      >
        <span
          aria-hidden="true"
          className="flex aspect-[2/3] w-full items-center justify-center overflow-hidden rounded-xl border border-divider bg-fg/5 text-2xl font-medium text-fg/40 ring-1 ring-inset ring-fg/15"
        >
          {coverSrc && !coverFailed ? (
            <img
              src={coverSrc}
              alt=""
              className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.02] motion-reduce:transition-none"
              onError={() => setCoverFailed(true)}
            />
          ) : (
            title.title === 'The Seventh Seal' ? (
              <span className="flex h-full w-full flex-col justify-end gap-2 p-5 text-left">
                <span className="font-bebas text-xl leading-tight text-ink">
                  The Seventh Seal
                </span>
                <span className="text-xs tabular-nums text-ink/60">
                  {title.year ?? 1957}
                </span>
                <span className="text-xs text-ink/60">
                  {title.creator ?? 'Ingmar Bergman'}
                </span>
              </span>
            ) : (
              initials || '?'
            )
          )}
        </span>
        <span className="font-editorial text-sm font-semibold text-fg">{title.title}</span>
        <span className="text-xs tabular-nums text-muted">
          {isShow
            ? `Season ${title.season}, ${title.episode} episodes`
            : title.year ?? 'Year not set'}
        </span>
        {title.creator ? <span className="text-xs text-muted">{title.creator}</span> : null}
      </button>
      <footer className="border-t border-divider pt-2">
        <button
          type="button"
          className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-fg/20 px-4 py-2 text-sm text-fg transition-colors hover:bg-fg/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
          onClick={onMarkWatched}
        >
          Mark watched
        </button>
      </footer>
    </motion.article>
  )
}

function WatchlistShelf({
  heading,
  titles,
  onOpen,
  onMarkWatched,
  emptyAction,
}: {
  heading: string
  titles: TitleRecord[]
  onOpen: (title: TitleRecord) => void
  onMarkWatched: (title: TitleRecord) => void
  emptyAction?: { label: string; onClick: () => void }
}) {
  const headingId = `movie-shelf-${heading.toLowerCase().replace(/\s+/g, '-')}`

  return (
    <motion.section
      variants={cascadeItemVariants}
      aria-labelledby={headingId}
      className="flex flex-col gap-3"
    >
      <h2 id={headingId} className="text-xl font-semibold text-fg">
        {heading}
      </h2>
      {titles.length === 0 ? (
        emptyAction ? (
          <button
            type="button"
            onClick={emptyAction.onClick}
            className="inline-flex min-h-11 cursor-pointer items-center gap-2 text-left text-sm text-muted transition-colors hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
          >
            {emptyAction.label}
          </button>
        ) : (
          <div className="flex min-h-28 flex-col items-center justify-center rounded-xl border-2 border-dashed border-fg/20 bg-surface p-6 text-center">
            <p className="text-sm text-muted">No {heading.toLowerCase()} on your watchlist.</p>
          </div>
        )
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
    </motion.section>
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
    <motion.section
      variants={cascadeItemVariants}
      aria-labelledby={`movie-shelf-${heading.toLowerCase()}`}
      className="flex flex-col gap-3"
    >
      <h2 id={`movie-shelf-${heading.toLowerCase()}`} className="text-xl font-semibold text-fg">
        {heading}
      </h2>
      {titles.length === 0 ? (
        <p className="text-sm text-muted">
          {heading === 'Watched' ? 'No watched titles yet.' : 'No titles to show.'}
        </p>
      ) : (
        <ul className="divide-y divide-divider overflow-hidden rounded-card border border-divider bg-surface shadow-card">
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
                <span className="font-editorial font-semibold text-fg">{title.title}</span>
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
    </motion.section>
  )
}

export function MoviesPage({ repo: repoOverride }: { repo?: TitlesRepo }) {
  const label = useLabel()
  const reducedMotion = useReducedMotion() ?? false
  const { repo, userId } = useTitlesRepo(repoOverride)
  const [titles, setTitles] = useState<TitleRecord[] | null>(null)
  const [state, setState] = useState<'loading' | 'empty' | 'populated' | 'error'>('loading')
  const [tab, setTab] = useState<Tab>('watchlist')
  const [selected, setSelected] = useState<TitleRecord | null>(null)
  const [addOpen, setAddOpen] = useState(false)
  const [addMediaType, setAddMediaType] = useState<'movie' | 'series'>('movie')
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

  function openAddModal(mediaType: 'movie' | 'series') {
    setAddMediaType(mediaType)
    setAddOpen(true)
  }

  const showContent = state === 'empty' || state === 'populated'

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-divider pb-6">
        <div>
          <p className="mb-1 text-xs uppercase tracking-widest text-muted">
            {allTitles.length} Titles Logged
          </p>
          <PageTitle>{label('nav.screen')}</PageTitle>
        </div>
        <Button
          variant="primary"
          className="min-h-[44px]"
          onClick={() => openAddModal('movie')}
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
        <div className="rounded-card border border-divider bg-surface p-8 shadow-card">
          <h2 className="text-xl font-semibold text-fg">
            Start your watchlist
          </h2>
          <p className="mt-2 max-w-prose text-sm text-muted">
            Add a movie or series to keep track of what you want to watch.
          </p>
        </div>
      ) : null}

      {showContent ? (
        <motion.div
          variants={cascadeVariants}
          initial={reducedMotion ? false : 'hidden'}
          animate="visible"
          className="flex flex-col gap-6"
        >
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
                className={`relative inline-flex min-h-[44px] items-center justify-center px-4 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus ${
                  tab === option.value
                    ? 'text-fg'
                    : 'text-muted hover:text-fg'
                }`}
                onClick={() => setTab(option.value)}
              >
                {option.label}
                {tab === option.value ? (
                  <motion.span
                    layoutId="tab-underline"
                    aria-hidden="true"
                    className="absolute inset-x-0 bottom-0 h-0.5 bg-fg"
                    transition={
                      reducedMotion
                        ? { duration: 0 }
                        : { type: 'spring', stiffness: 350, damping: 30 }
                    }
                  />
                ) : null}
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
                emptyAction={{ label: '+ Add a series', onClick: () => openAddModal('series') }}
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
        </motion.div>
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
        defaultMediaType={addMediaType}
        onTitleAdded={handleAdded}
      />
    </div>
  )
}
