import { describe, expect, it } from 'vitest'
import { scaledDimensions } from '../../src/shared/lib/image'
import { MAX_VOICE_SECONDS, pickAudioMimeType } from '../../src/shared/lib/audio'

describe('MAX_VOICE_SECONDS', () => {
  it('caps voice notes at 180 seconds', () => {
    expect(MAX_VOICE_SECONDS).toBe(180)
  })
})

describe('pickAudioMimeType', () => {
  it('prefers webm when supported', () => {
    expect(pickAudioMimeType((mimeType) => mimeType === 'audio/webm')).toBe('audio/webm')
  })

  it('falls back to mp4 when webm is unsupported', () => {
    expect(pickAudioMimeType((mimeType) => mimeType === 'audio/mp4')).toBe('audio/mp4')
  })

  it('returns null when nothing is supported', () => {
    expect(pickAudioMimeType(() => false)).toBeNull()
  })
})

describe('scaledDimensions', () => {
  it('downscales wide images preserving aspect ratio', () => {
    expect(scaledDimensions(3200, 1600, 1600)).toEqual({ width: 1600, height: 800 })
  })

  it('downscales tall images preserving aspect ratio', () => {
    expect(scaledDimensions(2400, 3200, 1600)).toEqual({ width: 1600, height: 2133 })
  })

  it('leaves images within the width limit unchanged', () => {
    expect(scaledDimensions(1200, 2400, 1600)).toEqual({ width: 1200, height: 2400 })
  })
})
