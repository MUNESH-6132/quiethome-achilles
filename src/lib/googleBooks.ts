import type { BookRow } from '../types/database'

export type GoogleBookResult = Pick<BookRow, 'title' | 'author' | 'cover_url'> & {
  id: string
}

export async function searchBooks(query: string): Promise<GoogleBookResult[]> {
  const url = `https://www.googleapis.com/books/v1/volumes?q=${encodeURIComponent(
    query,
  )}&maxResults=5`

  try {
    const response = await fetch(url, {
      headers: {
        Accept: 'application/json',
      },
    })

    if (!response.ok) {
      throw new Error(`Google Books search failed: ${response.statusText}`)
    }

    const data = await response.json()
    const results: GoogleBookResult[] = (data.items ?? []).map((item: any) => ({
      id: item.id,
      title: item.volumeInfo?.title ?? 'Untitled',
      author: item.volumeInfo?.authors?.join(', ') ?? null,
      cover_url:
        item.volumeInfo?.imageLinks?.thumbnail?.replace('http://', 'https://') ??
        null,
    }))

    return results
  } catch (error) {
    console.error('Google Books Error:', error)
    throw error
  }
}
