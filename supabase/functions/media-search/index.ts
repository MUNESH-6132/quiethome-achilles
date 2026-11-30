const CORS_HEADERS = {
  'Access-Control-Allow-Origin': Deno.env.get('APP_ORIGIN') ?? '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

type Kind = 'book' | 'movie' | 'tv'

type Candidate = {
  external_id: string
  title: string
  creator: string | null
  year: number | null
  cover_id: string | null
}

class HttpError extends Error {
  status: number

  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
  })
}

async function searchBooks(query: string): Promise<Candidate[]> {
  const params = new URLSearchParams({
    q: query,
    limit: '5',
    fields: 'key,title,author_name,first_publish_year,cover_i',
  })
  const response = await fetch(`https://openlibrary.org/search.json?${params.toString()}`)
  if (!response.ok) throw new HttpError(502, 'Open Library request failed')

  const data = (await response.json()) as {
    docs?: Array<{
      key?: string
      title?: string
      author_name?: string[]
      first_publish_year?: number
      cover_i?: number
    }>
  }

  return (data.docs ?? [])
    .slice(0, 5)
    .map((doc) => ({
      external_id: doc.key ?? '',
      title: doc.title ?? 'Untitled',
      creator: doc.author_name?.[0] ?? null,
      year: typeof doc.first_publish_year === 'number' ? doc.first_publish_year : null,
      cover_id: doc.cover_i != null ? String(doc.cover_i) : null,
    }))
    .filter((candidate) => candidate.external_id.length > 0)
}

async function searchTmdb(kind: 'movie' | 'tv', query: string): Promise<Candidate[]> {
  const apiKey = Deno.env.get('TMDB_API_KEY')
  if (!apiKey) throw new HttpError(500, 'TMDB_API_KEY is not configured')

  const params = new URLSearchParams({
    api_key: apiKey,
    query,
    include_adult: 'false',
  })
  const response = await fetch(
    `https://api.themoviedb.org/3/search/${kind}?${params.toString()}`
  )
  if (!response.ok) throw new HttpError(502, 'TMDB request failed')

  const data = (await response.json()) as {
    results?: Array<{
      id?: number
      title?: string
      name?: string
      release_date?: string
      first_air_date?: string
      poster_path?: string | null
    }>
  }

  return (data.results ?? []).slice(0, 5).map((result) => {
    const date = result.release_date ?? result.first_air_date ?? ''
    const year = /^\d{4}/.test(date) ? Number(date.slice(0, 4)) : null
    return {
      external_id: result.id != null ? String(result.id) : '',
      title: result.title ?? result.name ?? 'Untitled',
      creator: null,
      year,
      cover_id: result.poster_path ?? null,
    }
  }).filter((candidate) => candidate.external_id.length > 0)
}

Deno.serve(async (request) => {
  if (request.method === 'OPTIONS') {
    return new Response('ok', { headers: CORS_HEADERS })
  }
  if (request.method !== 'POST') {
    return json({ error: 'Method not allowed' }, 405)
  }

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return json({ error: 'Invalid JSON body' }, 400)
  }

  if (typeof body !== 'object' || body === null) {
    return json({ error: 'Body must be a JSON object' }, 400)
  }

  const { kind, query: rawQuery } = body as { kind?: unknown; query?: unknown }
  if (kind !== 'book' && kind !== 'movie' && kind !== 'tv') {
    return json({ error: "kind must be 'book', 'movie', or 'tv'" }, 400)
  }

  const query = typeof rawQuery === 'string' ? rawQuery.trim() : ''
  if (query.length === 0 || query.length > 200) {
    return json({ error: 'query must be between 1 and 200 characters' }, 400)
  }

  try {
    const candidates =
      kind === 'book' ? await searchBooks(query) : await searchTmdb(kind, query)
    return json({ candidates })
  } catch (error) {
    const status = error instanceof HttpError ? error.status : 502
    const message = error instanceof Error ? error.message : 'Upstream request failed'
    return json({ error: message }, status)
  }
})
