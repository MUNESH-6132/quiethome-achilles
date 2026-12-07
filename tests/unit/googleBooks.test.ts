import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  NetworkError,
  RateLimitError,
  searchBooks,
} from '../../src/lib/googleBooks'

const envHolder = vi.hoisted(() => ({
  VITE_GOOGLE_BOOKS_KEY: undefined as string | undefined,
}))

vi.mock('../../src/shared/lib/env', () => ({
  env: envHolder,
}))

const fetchMock = vi.fn()

function respond(body: unknown, status = 200) {
  fetchMock.mockResolvedValue({
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  })
}

function item(volumeInfo: Record<string, unknown>, id = 'vol-1') {
  return { id, volumeInfo }
}

function sentUrl(): URL {
  return new URL(fetchMock.mock.calls[0]![0] as string)
}

function sentInit(): RequestInit {
  return fetchMock.mock.calls[0]![1] as RequestInit
}

beforeEach(() => {
  fetchMock.mockReset()
  vi.stubGlobal('fetch', fetchMock)
  envHolder.VITE_GOOGLE_BOOKS_KEY = undefined
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('searchBooks request', () => {
  it('asks for 8 print books with a narrow field set', async () => {
    respond({ items: [] })
    await searchBooks('meditations')

    const url = sentUrl()
    expect(url.searchParams.get('q')).toBe('meditations')
    expect(url.searchParams.get('maxResults')).toBe('8')
    expect(url.searchParams.get('printType')).toBe('books')
    expect(url.searchParams.get('fields')).toBe(
      'items(id,volumeInfo(title,authors,imageLinks,publishedDate))',
    )
  })

  it('sends only the Accept header', async () => {
    respond({ items: [] })
    await searchBooks('meditations')

    expect(sentInit().headers).toEqual({ Accept: 'application/json' })
  })

  it('omits key when VITE_GOOGLE_BOOKS_KEY is blank', async () => {
    envHolder.VITE_GOOGLE_BOOKS_KEY = ''
    respond({ items: [] })
    await searchBooks('meditations')

    expect(sentUrl().searchParams.has('key')).toBe(false)
  })

  it('sends key when VITE_GOOGLE_BOOKS_KEY is set', async () => {
    envHolder.VITE_GOOGLE_BOOKS_KEY = 'test-key'
    respond({ items: [] })
    await searchBooks('meditations')

    expect(sentUrl().searchParams.get('key')).toBe('test-key')
  })

  it('passes the abort signal through', async () => {
    const controller = new AbortController()
    respond({ items: [] })
    await searchBooks('meditations', controller.signal)

    expect(sentInit().signal).toBe(controller.signal)
  })
})

describe('searchBooks errors', () => {
  it('throws RateLimitError on 429', async () => {
    respond({}, 429)
    await expect(searchBooks('meditations')).rejects.toBeInstanceOf(
      RateLimitError,
    )
  })

  it('throws NetworkError when the network fails', async () => {
    fetchMock.mockRejectedValue(new TypeError('Failed to fetch'))
    await expect(searchBooks('meditations')).rejects.toBeInstanceOf(
      NetworkError,
    )
  })

  it('rethrows AbortError untouched', async () => {
    fetchMock.mockRejectedValue(new DOMException('Aborted', 'AbortError'))
    await expect(searchBooks('meditations')).rejects.toMatchObject({
      name: 'AbortError',
    })
  })

  it('throws a plain error on other statuses', async () => {
    respond({}, 500)
    await expect(searchBooks('meditations')).rejects.toThrow(
      'Google Books returned 500',
    )
  })
})

describe('searchBooks mapping', () => {
  it('upgrades the cover to https and strips edge=curl', async () => {
    respond({
      items: [
        item({
          title: 'Meditations',
          authors: ['Marcus Aurelius'],
          imageLinks: {
            thumbnail:
              'http://books.google.com/books/content?id=x&printsec=frontcover&img=1&edge=curl',
          },
        }),
      ],
    })

    const [book] = await searchBooks('meditations')
    expect(book).toEqual({
      external_id: 'vol-1',
      title: 'Meditations',
      author: 'Marcus Aurelius',
      cover_url:
        'https://books.google.com/books/content?id=x&printsec=frontcover&img=1',
    })
  })

  it('falls back to smallThumbnail', async () => {
    respond({
      items: [
        item({
          title: 'Meditations',
          imageLinks: { smallThumbnail: 'https://example.com/s.jpg' },
        }),
      ],
    })

    const [book] = await searchBooks('meditations')
    expect(book?.cover_url).toBe('https://example.com/s.jpg')
  })

  it('uses Unknown author when authors are missing', async () => {
    respond({ items: [item({ title: 'Meditations' })] })

    const [book] = await searchBooks('meditations')
    expect(book?.author).toBe('Unknown author')
  })

  it('returns a null cover when imageLinks are missing', async () => {
    respond({ items: [item({ title: 'Meditations' })] })

    const [book] = await searchBooks('meditations')
    expect(book?.cover_url).toBeNull()
  })

  it('skips results with no title', async () => {
    respond({
      items: [
        item({ authors: ['Anon'] }, 'no-title'),
        item({ title: 'Meditations' }, 'good'),
      ],
    })

    const books = await searchBooks('meditations')
    expect(books.map((b) => b.external_id)).toEqual(['good'])
  })

  it('returns an empty list when items is absent', async () => {
    respond({})
    await expect(searchBooks('meditations')).resolves.toEqual([])
  })
})
