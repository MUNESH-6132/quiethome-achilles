import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { Button } from '../../shared/ui/Button'
import { SegmentedControl } from '../../shared/ui/SegmentedControl'
import { playCompletionChime } from './FocusChime'
import type { FocusRepo, FocusSessionInput } from './focusRepo'

type Preset = '25' | '50' | 'custom'

type Props = {
  repo: FocusRepo
  onSaved?: () => void
}

function formatClock(seconds: number): string {
  const minutes = Math.floor(seconds / 60)
  const remainder = seconds % 60
  return `${String(minutes).padStart(2, '0')}:${String(remainder).padStart(2, '0')}`
}

function presetSeconds(preset: Preset, customMinutes: string): number {
  if (preset === '25') return 25 * 60
  if (preset === '50') return 50 * 60
  const parsed = Number(customMinutes)
  const minutes = Number.isFinite(parsed) ? Math.min(180, Math.max(1, parsed)) : 1
  return minutes * 60
}

export function FocusPlayer({ repo, onSaved }: Props) {
  const containerRef = useRef<HTMLDivElement>(null)
  const [preset, setPreset] = useState<Preset>('25')
  const [customMinutes, setCustomMinutes] = useState('45')
  const [durationSeconds, setDurationSeconds] = useState(25 * 60)
  const [remainingSeconds, setRemainingSeconds] = useState(25 * 60)
  const [running, setRunning] = useState(false)
  const [fullscreen, setFullscreen] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const [pending, setPending] = useState<FocusSessionInput | null>(null)

  const durationRef = useRef(durationSeconds)
  const remainingRef = useRef(remainingSeconds)
  const savedRef = useRef(false)
  const repoRef = useRef(repo)
  const onSavedRef = useRef(onSaved)

  useEffect(() => {
    repoRef.current = repo
  }, [repo])

  useEffect(() => {
    onSavedRef.current = onSaved
  }, [onSaved])

  useEffect(() => {
    const sync = () => setFullscreen(Boolean(document.fullscreenElement))
    document.addEventListener('fullscreenchange', sync)
    return () => document.removeEventListener('fullscreenchange', sync)
  }, [])

  function setRemaining(value: number) {
    const next = Math.max(0, Math.min(durationRef.current, value))
    remainingRef.current = next
    setRemainingSeconds(next)
  }

  async function persist(input: FocusSessionInput, completed: boolean) {
    if (completed) playCompletionChime()
    try {
      await repoRef.current.save(input)
      setPending(null)
      setMessage(
        completed ? 'Focus session completed and saved.' : 'Aborted session saved.',
      )
      onSavedRef.current?.()
    } catch {
      setPending(input)
      setMessage('Could not save this session. Retry.')
    }
  }

  function recordAborted() {
    const elapsed = durationRef.current - remainingRef.current
    if (elapsed <= 0 || savedRef.current) return
    savedRef.current = true
    void persist(
      {
        duration_seconds: durationRef.current,
        actual_duration_seconds: elapsed,
        completed: false,
        book_id: null,
        title_id: null,
        notes: null,
      },
      false,
    )
  }

  useEffect(() => {
    if (!running) return
    const startedAt = Date.now()
    const startRemaining = remainingRef.current
    const tick = () => {
      // oxlint-disable-next-line react/purity
      const elapsed = Math.floor((Date.now() - startedAt) / 1000)
      const next = Math.max(0, startRemaining - elapsed)
      setRemaining(next)
      if (next <= 0) {
        setRunning(false)
        if (!savedRef.current) {
          savedRef.current = true
          void persist(
            {
              duration_seconds: durationRef.current,
              actual_duration_seconds: durationRef.current,
              completed: true,
              book_id: null,
              title_id: null,
              notes: null,
            },
            true,
          )
        }
      }
    }
    const timer = window.setInterval(tick, 250)
    return () => window.clearInterval(timer)
  }, [running])

  function applyDuration(seconds: number) {
    recordAborted()
    setRunning(false)
    durationRef.current = seconds
    setDurationSeconds(seconds)
    setRemaining(seconds)
    savedRef.current = false
    setPending(null)
    setMessage(null)
  }

  function changePreset(next: Preset) {
    setPreset(next)
    applyDuration(presetSeconds(next, customMinutes))
  }

  function changeCustomMinutes(event: FormEvent<HTMLInputElement>) {
    const raw = event.currentTarget.value
    setCustomMinutes(raw)
    if (preset === 'custom') {
      applyDuration(presetSeconds('custom', raw))
    }
  }

  function togglePlay() {
    if (remainingRef.current <= 0) return
    setMessage(null)
    setRunning((value) => !value)
  }

  function reset() {
    recordAborted()
    setRunning(false)
    setRemaining(durationRef.current)
    savedRef.current = false
    setPending(null)
    setMessage(null)
  }

  function toggleFullscreen() {
    const element = containerRef.current
    if (!document.fullscreenElement) {
      if (element?.requestFullscreen) {
        void element.requestFullscreen().catch(() => undefined)
      }
    } else if (document.exitFullscreen) {
      void document.exitFullscreen().catch(() => undefined)
    }
  }

  const label = running
    ? 'Pause'
    : remainingSeconds < durationSeconds && remainingSeconds > 0
      ? 'Resume'
      : 'Play'

  return (
    <div
      ref={containerRef}
      className="flex w-full flex-col items-center gap-8 rounded-3xl border border-border-strong bg-panel p-8 md:p-12 shadow-sm"
    >
      <div className="flex flex-wrap items-center justify-center gap-3">
        <SegmentedControl<Preset>
          aria-label="Focus duration preset"
          options={[
            { value: '25', label: '25m' },
            { value: '50', label: '50m' },
            { value: 'custom', label: 'Custom' },
          ]}
          value={preset}
          onChange={changePreset}
        />
        {preset === 'custom' ? (
          <label className="flex min-h-[44px] items-center gap-2 text-sm text-muted">
            <span>Minutes</span>
            <input
              type="number"
              min="1"
              max="180"
              value={customMinutes}
              onChange={changeCustomMinutes}
              className="h-11 w-20 rounded-full border border-border-strong bg-transparent px-3 text-center text-fg focus-visible:outline-2 focus-visible:outline-focus"
            />
          </label>
        ) : null}
      </div>

      <div
        className="font-[Bebas_Neue] text-6xl leading-none text-fg md:text-8xl"
        role="timer"
        aria-label={`${Math.ceil(remainingSeconds / 60)} minutes remaining`}
      >
        {formatClock(remainingSeconds)}
      </div>

      <div className="flex flex-wrap items-center justify-center gap-3">
        <Button variant="accent" onClick={togglePlay} disabled={remainingSeconds <= 0}>
          {label}
        </Button>
        <Button variant="outline" onClick={reset}>
          Reset
        </Button>
        <Button variant="outline" onClick={toggleFullscreen}>
          {fullscreen ? 'Exit fullscreen' : 'Fullscreen'}
        </Button>
      </div>

      <output className="min-h-6 text-center text-sm text-muted">
        {message ?? (running ? 'Stay with it. Time is moving.' : 'Ready when you are.')}
      </output>
      {pending ? (
        <Button variant="outline" onClick={() => void persist(pending, pending.completed)}>
          Retry save
        </Button>
      ) : null}
    </div>
  )
}
