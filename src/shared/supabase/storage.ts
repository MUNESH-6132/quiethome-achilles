import { getSupabaseClient } from './client'

export const USER_QUOTA_BYTES = 25 * 1024 * 1024

export function checkQuota(currentUsedBytes: number, incomingBytes: number): boolean {
  return currentUsedBytes + incomingBytes <= USER_QUOTA_BYTES
}

export async function getSignedUrl(
  bucket: string,
  path: string,
  expiresIn = 3600
): Promise<string | null> {
  const client = getSupabaseClient()
  if (!client) return null

  const { data, error } = await client.storage.from(bucket).createSignedUrl(path, expiresIn)
  if (error) return null
  return data.signedUrl
}

export async function uploadMedia(
  bucket: string,
  path: string,
  file: Blob,
  currentUsedBytes: number
): Promise<string | null> {
  if (!checkQuota(currentUsedBytes, file.size)) {
    throw new Error('Storage quota exceeded (25 MB limit)')
  }

  const client = getSupabaseClient()
  if (!client) return null

  const { error } = await client.storage.from(bucket).upload(path, file)
  if (error) throw new Error(error.message)
  return path
}
