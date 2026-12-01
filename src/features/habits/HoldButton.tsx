import { useEffect, useId, useRef, useState } from 'react'
import type {
  KeyboardEvent as ReactKeyboardEvent,
  PointerEvent as ReactPointerEvent,
  ReactNode,
} from 'react'

const RADIUS = 18
const CIRCUMFERENCE = 2 * Math.PI * RADIUS

export function HoldButton({
  onComplete,
  children,
  durationMs = 800,
  disabled = false,
  'aria-label': ariaLabel,
  className = '',
}: {
  onComplete: () => void
  children: ReactNode
  durationMs?: number
  disabled?: boolean
  'aria-label'?: string
  className?: string
}) {
  const [progress, setProgress] = useState(0)
  const [confirmed, setConfirmed] = useState(false)
  const frame = useRef<number | null>(null)
  const startedAt = useRef<number | null>(null)
  const fired = useRef(false)
  const pointerStart = useRef<{ x: number; y: number } | null>(null)
  const resetTimer = useRef<number | null>(null)

  function stopFrame() {
    if (frame.current !== null) cancelAnimationFrame(frame.current)
    frame.current = null
    startedAt.current = null
  }

  function complete() {
    if (fired.current) return
    fired.current = true
    stopFrame()
    setProgress(1)
    setConfirmed(true)
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(10)
    }
    onComplete()
    resetTimer.current = window.setTimeout(() => {
      fired.current = false
      setProgress(0)
      setConfirmed(false)
    }, 500)
  }

  function tick() {
    if (startedAt.current === null) return
    // oxlint-disable-next-line react/purity
    const next = Math.min(1, (Date.now() - startedAt.current) / durationMs)
    setProgress(next)
    if (next >= 1) {
      complete()
      return
    }
    frame.current = requestAnimationFrame(tick)
  }

  function begin(x?: number, y?: number) {
    if (disabled || fired.current) return
    stopFrame()
    if (resetTimer.current !== null) window.clearTimeout(resetTimer.current)
    resetTimer.current = null
    startedAt.current = Date.now()
    pointerStart.current =
      x !== undefined && y !== undefined ? { x, y } : null
    setConfirmed(false)
    setProgress(0)
    frame.current = requestAnimationFrame(tick)
  }

  function cancelHold() {
    if (fired.current) return
    stopFrame()
    pointerStart.current = null
    setProgress(0)
  }

  function handlePointerDown(event: ReactPointerEvent<HTMLButtonElement>) {
    if (event.button > 0) return
    event.currentTarget.setPointerCapture?.(event.pointerId)
    begin(event.clientX, event.clientY)
  }

  function handlePointerMove(event: ReactPointerEvent<HTMLButtonElement>) {
    if (!pointerStart.current) return
    const distance = Math.hypot(
      event.clientX - pointerStart.current.x,
      event.clientY - pointerStart.current.y,
    )
    if (distance > 20) cancelHold()
  }

  function handleKeyDown(event: ReactKeyboardEvent<HTMLButtonElement>) {
    if (event.key !== ' ' && event.key !== 'Enter') return
    event.preventDefault()
    if (event.repeat) return
    begin()
  }

  function handleKeyUp(event: ReactKeyboardEvent<HTMLButtonElement>) {
    if (event.key !== ' ' && event.key !== 'Enter') return
    event.preventDefault()
    cancelHold()
  }

  useEffect(() => {
    function handleBlur() {
      if (!fired.current) cancelHold()
    }
    window.addEventListener('blur', handleBlur)
    return () => {
      window.removeEventListener('blur', handleBlur)
      stopFrame()
      if (resetTimer.current !== null) window.clearTimeout(resetTimer.current)
    }
  }, [])

  const hintId = useId()

  return (
    <button
      type="button"
      aria-label={ariaLabel}
      aria-describedby={hintId}
      disabled={disabled}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={cancelHold}
      onPointerCancel={cancelHold}
      onPointerLeave={cancelHold}
      onKeyDown={handleKeyDown}
      onKeyUp={handleKeyUp}
      className={`relative inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full border border-border-strong px-5 text-sm font-medium text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus disabled:opacity-50 ${className}`}
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 44 44"
        className="pointer-events-none absolute inset-0 h-full w-full -rotate-90 text-accent-text"
      >
        <circle
          cx="22"
          cy="22"
          r={RADIUS}
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          className="text-divider"
        />
        <circle
          cx="22"
          cy="22"
          r={RADIUS}
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeDasharray={CIRCUMFERENCE}
          strokeDashoffset={CIRCUMFERENCE * (1 - progress)}
        />
      </svg>
      <span className="relative z-10">
        {confirmed ? 'Confirmed' : children}
      </span>
      <span id={hintId} className="sr-only">
        Hold for {Math.round(durationMs / 100) / 10} seconds to confirm.
      </span>
      <span aria-live="polite" className="sr-only">
        {confirmed ? 'Confirmed' : ''}
      </span>
    </button>
  )
}
