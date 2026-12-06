import { APP_NAME } from '../shared/config'

export interface OpenLibraryBookResult {
  key: string
  title: string
  author_name: string[] | null
  cover_i: number | null
}

export async function searchBooks(query: string): Promise<OpenLibraryBookResult[]> {
  const url = `https://openlibrary.org/search.json?q=${encodeURIComponent(
    query,
  )}&limit=5`

  try {
    const response = await fetch(url, {
      headers: {
        'User-Agent': `${APP_NAME}App/1.0`,
        Accept: 'application/json',
      },
    })

    if (!response.ok) {
      throw new Error(`Open Library search failed: ${response.statusText}`)
    }

    const data = await response.json()
    const results: OpenLibraryBookResult[] = (data.docs ?? []).map((item: any) => ({
      key: item.key,
      title: item.title,
      author_name: item.author_name ?? null,
      cover_i: item.cover_i ?? null,
    }))

    return results
  } catch (error) {
    console.error('OpenLibrary Error:', error)
    throw error
  }
}
