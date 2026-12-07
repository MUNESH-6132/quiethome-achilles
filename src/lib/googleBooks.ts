import type { BookRow } from '../types/database'
import { env } from '../shared/lib/env'

export type GoogleBookResult = Pick<BookRow, 'title' | 'author' | 'cover_url'> & {
  external_id: string
}

export class RateLimitError extends Error {}
export class NetworkError extends Error {}

const ENDPOINT = 'https://www.googleapis.com/books/v1/volumes'

export async function searchBooks(
  query: string,
  signal?: AbortSignal,
): Promise<GoogleBookResult[]> {
  const params = new URLSearchParams({
    q: query,
    maxResults: '8',
    printType: 'books',
    fields: 'items(id,volumeInfo(title,authors,imageLinks,publishedDate))',
  })
  const key = env.VITE_GOOGLE_BOOKS_KEY
  if (key) params.set('key', key)

  let response: Response
  try {
    response = await fetch(`${ENDPOINT}?${params}`, {
      signal,
      headers: { Accept: 'application/json' },
    })
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') throw error
    throw new NetworkError('Network request failed')
  }

  if (response.status === 429) throw new RateLimitError('Rate limited')
  if (!response.ok) throw new Error(`Google Books returned ${response.status}`)

  const data = await response.json()
  return (data.items ?? [])
    .filter((item: any) => item.volumeInfo?.title)
    .map((item: any) => {
      const links = item.volumeInfo.imageLinks
      const raw: string | undefined = links?.thumbnail ?? links?.smallThumbnail
      return {
        external_id: item.id,
        title: item.volumeInfo.title,
        author: item.volumeInfo.authors?.join(', ') ?? 'Unknown author',
        cover_url: raw
          ? raw.replace('http://', 'https://').replace('&edge=curl', '')
          : null,
      }
    })
}
