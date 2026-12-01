type AudioWindow = typeof window & {
  webkitAudioContext?: typeof AudioContext
}

let sharedContext: AudioContext | null = null

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null
  if (sharedContext) return sharedContext
  const scope = window as AudioWindow
  const AudioCtor = scope.AudioContext ?? scope.webkitAudioContext
  if (!AudioCtor) return null
  try {
    sharedContext = new AudioCtor()
    return sharedContext
  } catch {
    return null
  }
}

export function playCompletionChime(): boolean {
  const context = getAudioContext()
  if (!context) return false

  try {
    if (context.state === 'suspended') {
      void context.resume().catch(() => undefined)
    }
    const now = context.currentTime
    const master = context.createGain()
    master.gain.setValueAtTime(0.0001, now)
    master.gain.exponentialRampToValueAtTime(0.18, now + 0.03)
    master.gain.exponentialRampToValueAtTime(0.0001, now + 1.2)
    master.connect(context.destination)

    ;[523.25, 659.25, 783.99].forEach((frequency, index) => {
      const oscillator = context.createOscillator()
      const envelope = context.createGain()
      oscillator.type = 'sine'
      oscillator.frequency.setValueAtTime(frequency, now)
      envelope.gain.setValueAtTime(0.0001, now)
      envelope.gain.exponentialRampToValueAtTime(0.12 / (index + 1), now + 0.02)
      envelope.gain.exponentialRampToValueAtTime(0.0001, now + 1.1)
      oscillator.connect(envelope)
      envelope.connect(master)
      oscillator.start(now)
      oscillator.stop(now + 1.2)
      oscillator.onended = () => {
        oscillator.disconnect()
        envelope.disconnect()
      }
    })

    window.setTimeout(() => master.disconnect(), 1400)
    return true
  } catch {
    return false
  }
}
