import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('../../src/shared/supabase/client', () => ({
  getSupabaseClient: vi.fn(),
}))

import { getSupabaseClient } from '../../src/shared/supabase/client'
import {
  USER_QUOTA_BYTES,
  checkQuota,
  uploadMedia,
} from '../../src/shared/supabase/storage'

const clientMock = vi.mocked(getSupabaseClient)

describe('checkQuota', () => {
  it('passes at exactly the 25 MB limit', () => {
    expect(checkQuota(USER_QUOTA_BYTES, 0)).toBe(true)
    expect(checkQuota(USER_QUOTA_BYTES - 1, 1)).toBe(true)
  })

  it('fails one byte over the 25 MB limit', () => {
    expect(checkQuota(USER_QUOTA_BYTES, 1)).toBe(false)
    expect(checkQuota(USER_QUOTA_BYTES - 1, 2)).toBe(false)
  })
})

describe('uploadMedia', () => {
  beforeEach(() => {
    clientMock.mockReset()
  })

  it('rejects over-quota uploads before calling the client', async () => {
    const file = new Blob(['x'])
    await expect(
      uploadMedia('media', 'a.webp', file, USER_QUOTA_BYTES)
    ).rejects.toThrow('Storage quota exceeded (25 MB limit)')
    expect(clientMock).not.toHaveBeenCalled()
  })

  it('returns null in mock mode', async () => {
    clientMock.mockReturnValue(null)
    const file = new Blob(['x'])
    await expect(uploadMedia('media', 'a.webp', file, 0)).resolves.toBeNull()
  })
})
