const TMDB_READ_TOKEN = import.meta.env.VITE_TMDB_READ_TOKEN

export interface TmdbMovieResult {
  id: number
  title: string
  release_date: string
  poster_path: string | null
}

export async function searchMovies(query: string): Promise<TmdbMovieResult[]> {
  if (!TMDB_READ_TOKEN) {
    throw new Error('TMDB read token is not configured.')
  }

  const url = `https://api.themoviedb.org/3/search/movie?query=${encodeURIComponent(
    query,
  )}&include_adult=false&language=en-US&page=1`

  try {
    const response = await fetch(url, {
      headers: {
        Authorization: `Bearer ${TMDB_READ_TOKEN}`,
        Accept: 'application/json',
      },
    })

    if (!response.ok) {
      throw new Error(`TMDB search failed: ${response.statusText}`)
    }

    const data = await response.json()
    const results: TmdbMovieResult[] = (data.results ?? []).map((item: any) => ({
      id: item.id,
      title: item.title,
      release_date: item.release_date ?? '',
      poster_path: item.poster_path ?? null,
    }))

    return results
  } catch (error) {
    console.error('TMDB search error:', error)
    throw error
  }
}
