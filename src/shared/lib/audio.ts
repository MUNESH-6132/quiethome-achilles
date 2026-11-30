export const MAX_VOICE_SECONDS = 180

const AUDIO_MIME_TYPES = ['audio/webm', 'audio/mp4'] as const

export type VoiceRecording = {
  blob: Blob
  mimeType: string
  durationSeconds: number
}

export type VoiceRecorder = {
  stop: () => Promise<VoiceRecording>
}

function defaultIsTypeSupported(mimeType: string) {
  return typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(mimeType)
}

export function pickAudioMimeType(
  isTypeSupported: (mimeType: string) => boolean = defaultIsTypeSupported
): string | null {
  return AUDIO_MIME_TYPES.find((mimeType) => isTypeSupported(mimeType)) ?? null
}

export async function startVoiceRecording(
  onAutoStop?: (recording: VoiceRecording) => void
): Promise<VoiceRecorder> {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
  const mimeType = pickAudioMimeType()
  const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined)
  const chunks: Blob[] = []
  const startedAt = Date.now()
  let timer: ReturnType<typeof setTimeout> | undefined

  recorder.addEventListener('dataavailable', (event) => {
    if (event.data.size > 0) chunks.push(event.data)
  })

  const finished = new Promise<VoiceRecording>((resolve) => {
    recorder.addEventListener('stop', () => {
      stream.getTracks().forEach((track) => track.stop())
      const resolvedMimeType = recorder.mimeType || mimeType || chunks[0]?.type || ''
      resolve({
        blob: new Blob(chunks, { type: resolvedMimeType }),
        mimeType: resolvedMimeType,
        durationSeconds: Math.min(
          MAX_VOICE_SECONDS,
          Math.round((Date.now() - startedAt) / 1000)
        ),
      })
    })
  })

  function stop() {
    if (timer) clearTimeout(timer)
    if (recorder.state !== 'inactive') recorder.stop()
    return finished
  }

  recorder.start()
  timer = setTimeout(() => {
    void stop().then((recording) => onAutoStop?.(recording))
  }, MAX_VOICE_SECONDS * 1000)

  return { stop }
}
