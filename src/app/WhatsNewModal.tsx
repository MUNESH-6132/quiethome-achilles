import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import { CHANGELOG } from '../content/changelog'
import { Button } from '../shared/ui/Button'

const STORAGE_KEY = 'last_seen_version'

function minorVersion(version: string) {
  return version.split('.').slice(0, 2).join('.')
}

export function WhatsNewModal() {
  const navigate = useNavigate()
  const dialogRef = useRef<HTMLDialogElement>(null)
  const current = CHANGELOG[0]
  const [open, setOpen] = useState(() => {
    if (!current) return false
    const stored = localStorage.getItem(STORAGE_KEY)
    if (!stored) {
      localStorage.setItem(STORAGE_KEY, current.version)
      return false
    }
    if (minorVersion(stored) === minorVersion(current.version)) return false
    localStorage.setItem(STORAGE_KEY, current.version)
    return true
  })

  useEffect(() => {
    if (!open) return
    const previous = document.activeElement as HTMLElement | null
    dialogRef.current?.focus()

    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        event.preventDefault()
        setOpen(false)
        return
      }
      if (event.key !== 'Tab' || !dialogRef.current) return
      const focusable = dialogRef.current.querySelectorAll<HTMLElement>(
        'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
      )
      const first = focusable[0]
      const last = focusable[focusable.length - 1]
      if (!first || !last) return
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }

    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('keydown', onKey)
      previous?.focus()
    }
  }, [open])

  if (!open || !current) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <button
        type="button"
        aria-label="Close what is new"
        onClick={() => setOpen(false)}
        className="absolute inset-0 bg-bg"
      />
      <dialog
        ref={dialogRef}
        open
        aria-modal="true"
        aria-labelledby="whats-new-title"
        tabIndex={-1}
        className="relative m-0 w-full max-w-md rounded-card border border-border-strong bg-surface p-6 text-fg"
      >
        <p className="text-xs uppercase tracking-widest text-muted">
          Version {current.version}
        </p>
        <h2 id="whats-new-title" className="mt-2 text-xl font-semibold text-fg">
          {current.title}
        </h2>
        <ul className="mt-4 flex flex-col gap-3">
          {current.items.map((item) => (
            <li key={item.text} className="flex gap-3 text-sm">
              <span className="text-xs uppercase tracking-wide text-accent-text">
                {item.kind}
              </span>
              <span className="text-muted">{item.text}</span>
            </li>
          ))}
        </ul>
        <div className="mt-6 flex flex-col gap-3">
          <Button variant="primary" className="w-full" onClick={() => setOpen(false)}>
            Got it
          </Button>
          <Button
            variant="outline"
            className="w-full"
            onClick={() => {
              setOpen(false)
              navigate('/whats-new')
            }}
          >
            See all updates
          </Button>
        </div>
      </dialog>
    </div>
  )
}
