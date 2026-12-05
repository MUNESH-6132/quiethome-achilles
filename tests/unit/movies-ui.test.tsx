import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { LabelStyleProvider } from '../../src/app/LabelStyleContext'
import type { TitleRecord, TitlesRepo } from '../../src/features/movies/titlesRepo'
import { MoviesPage } from '../../src/features/movies/MoviesPage'
import { EpisodeStepper } from '../../src/features/movies/EpisodeStepper'

const titles: TitleRecord[] = [
  {
    id: 'show-1',
    user_id: 'user-1',
    client_id: 'client-show-1',
    title: 'The Bear',
    creator: 'Christopher Storer',
    year: 2022,
    media_type: 'tv',
    status: 'watching',
    season: 2,
    episode: 3,
    runtime_min: 30,
    genre: 'Drama',
    notes: null,
    source: 'manual',
    match_state: 'none',
    external_id: null,
    cover_id: null,
  },
  {
    id: 'movie-1',
    user_id: 'user-1',
    client_id: 'client-movie-1',
    title: 'The Seventh Seal',
    creator: 'Ingmar Bergman',
    year: 1957,
    media_type: 'movie',
    status: 'watchlist',
    season: 1,
    episode: 0,
    runtime_min: 96,
    genre: 'Fantasy',
    notes: null,
    source: 'manual',
    match_state: 'none',
    external_id: null,
    cover_id: null,
  },
  {
    id: 'movie-2',
    user_id: 'user-1',
    client_id: 'client-movie-2',
    title: 'Letters from a Stoic',
    creator: 'Seneca',
    year: 65,
    media_type: 'movie',
    status: 'watched',
    season: 1,
    episode: 0,
    runtime_min: 90,
    genre: 'Drama',
    notes: null,
    source: 'manual',
    match_state: 'none',
    external_id: null,
    cover_id: null,
  },
]

function makeRepo(rows: TitleRecord[]) {
  const updateTitle = vi.fn(
    async (id: string, updates: Partial<TitleRecord>): Promise<TitleRecord | null> => {
      const current = rows.find((title) => title.id === id)
      return current ? { ...current, ...updates } : null
    },
  )

  const repo: TitlesRepo = {
    list: async () => rows,
    add: async () => null,
    updateTitle,
    remove: async () => {},
  }

  return { repo, updateTitle }
}

function renderMoviesPage(repo: TitlesRepo) {
  return render(
    <LabelStyleProvider>
      <MemoryRouter>
        <MoviesPage repo={repo} />
      </MemoryRouter>
    </LabelStyleProvider>,
  )
}

describe('MoviesPage', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('renders the three tabs and splits the watchlist into movies and series', async () => {
    renderMoviesPage(makeRepo(titles).repo)

    expect(await screen.findByRole('heading', { name: 'Movies' })).toBeTruthy()
    expect(screen.getByRole('heading', { name: 'Series' })).toBeTruthy()
    expect(screen.getAllByRole('tab')).toHaveLength(3)
    expect(screen.getByRole('tab', { name: 'Watchlist' })).toBeTruthy()
    expect(screen.getByRole('tab', { name: 'Watched' })).toBeTruthy()
    expect(screen.getByRole('tab', { name: 'All' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Mark watched' })).toBeTruthy()
    expect(screen.getAllByText('The Seventh Seal')).toHaveLength(2)
    expect(screen.queryByText('The Bear')).toBeNull()
    expect(screen.getByRole('button', { name: 'Mark watched' }).className).toContain(
      'min-h-[44px]',
    )
  })

  it('shows watched titles together and all titles in their tabs', async () => {
    renderMoviesPage(makeRepo(titles).repo)
    await screen.findByRole('heading', { name: 'Movies' })

    fireEvent.click(screen.getByRole('tab', { name: 'Watched' }))
    expect(screen.getByRole('heading', { name: 'Watched' })).toBeTruthy()
    expect(screen.getByText('Letters from a Stoic')).toBeTruthy()
    expect(screen.queryByText('The Seventh Seal')).toBeNull()

    fireEvent.click(screen.getByRole('tab', { name: 'All' }))
    expect(screen.getByRole('heading', { name: 'All' })).toBeTruthy()
    expect(screen.getByText('The Bear')).toBeTruthy()
    expect(screen.getByText('The Seventh Seal')).toBeTruthy()
  })

  it('shows the empty state and opens the add modal from its CTA', async () => {
    renderMoviesPage(makeRepo([]).repo)

    expect(await screen.findByText('Start your watchlist')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: '+ Add title' }))
    expect(screen.getByRole('dialog')).toBeTruthy()
  })

  it('updates title state through the detail modal status switcher', async () => {
    const { repo, updateTitle } = makeRepo(titles)
    renderMoviesPage(repo)
    await screen.findByRole('heading', { name: 'Movies' })
    fireEvent.click(screen.getByRole('tab', { name: 'All' }))

    fireEvent.click(screen.getByRole('button', { name: /The Bear/ }))

    const dialog = screen.getByRole('dialog')
    fireEvent.click(within(dialog).getByRole('button', { name: 'Watched' }))

    await waitFor(() => {
      expect(updateTitle).toHaveBeenCalledWith('show-1', { status: 'watched' })
    })
    await waitFor(() => {
      expect(
        within(dialog).getByRole('button', { name: 'Watched' }),
      ).toHaveAttribute('aria-pressed', 'true')
    })
  })
})

describe('EpisodeStepper', () => {
  it('increments the episode and season with accessible controls', () => {
    const onChange = vi.fn()

    render(
      <EpisodeStepper season={1} episode={2} onChange={onChange} />,
    )

    fireEvent.click(screen.getByRole('button', { name: 'Increase episode' }))
    expect(onChange).toHaveBeenCalledWith({ season: 1, episode: 3 })

    fireEvent.click(screen.getByRole('button', { name: 'Increase season' }))
    expect(onChange).toHaveBeenCalledWith({ season: 2, episode: 2 })
  })
})
