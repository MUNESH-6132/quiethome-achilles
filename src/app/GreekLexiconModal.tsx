import { useEffect, useRef, useState } from 'react'
import { LEXICON } from '../i18n/lexicon'
import { useLabel } from '../i18n/useLabel'
import { Button } from '../shared/ui/Button'
import { PageTitle } from '../shared/ui/PageTitle'

export function GreekLexiconModal({
  open,
  onClose,
}: {
  open: boolean
  onClose: () => void
}) {
  const label = useLabel()
  const [active, setActive] = useState(0)
  const [detailOpen, setDetailOpen] = useState(false)
  const [paused, setPaused] = useState(false)
  const trackRef = useRef<HTMLDivElement>(null)
  const entry = LEXICON[active]

  useEffect(() => {
    if (!open) return
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        if (detailOpen) setDetailOpen(false)
        else onClose()
      }
      if (event.key === 'ArrowLeft') {
        setActive((v) => (v - 1 + LEXICON.length) % LEXICON.length)
      }
      if (event.key === 'ArrowRight') {
        setActive((v) => (v + 1) % LEXICON.length)
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open, onClose, detailOpen])

  function openEntry(index: number) {
    setActive(index)
    setDetailOpen(true)
  }

  function prev() {
    setActive((v) => (v - 1 + LEXICON.length) % LEXICON.length)
  }

  function next() {
    setActive((v) => (v + 1) % LEXICON.length)
  }

  if (!open || !entry) return null

  return (
    <dialog
      open
      aria-modal="true"
      aria-label={label('lexicon.title')}
      className="fixed inset-0 z-50 m-0 flex h-full w-full max-w-none flex-col overflow-y-auto bg-bg p-0 text-fg border-none"
    >
      <div className="mx-auto w-full max-w-6xl px-4 py-6 md:px-8">
        <div className="flex items-start justify-between gap-4">
          <div>
            <PageTitle>{label('lexicon.title')}</PageTitle>
            <p className="mt-1 text-sm text-muted">{label('lexicon.subtitle')}</p>
          </div>
          <Button variant="outline" className="min-h-[44px] min-w-[44px] px-0" onClick={onClose}>
            {label('lexicon.close')}
          </Button>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-x-6 gap-y-4">
          {LEXICON.map((item, index) => (
            <button
              key={item.number}
              type="button"
              onClick={() => openEntry(index)}
              aria-current={index === active ? 'true' : undefined}
              className={`flex min-h-[44px] flex-col justify-center px-1 py-2 text-left transition-colors ${
                index === active ? 'text-accent-text' : 'text-muted hover:text-fg'
              }`}
            >
              <span className="text-[14px] font-medium">{item.greek}</span>
              <span className="text-[12px] opacity-80">{item.plain}</span>
            </button>
          ))}
        </div>

        <div className="mt-8">
          <p className="text-xs text-muted mb-2">Browse the words behind the navigation.</p>
          <div
            ref={trackRef}
            className="overflow-hidden py-8 relative"
            onMouseEnter={() => setPaused(true)}
            onMouseLeave={() => setPaused(false)}
            onFocus={() => setPaused(true)}
            onBlur={() => setPaused(false)}
          >
            <div
              className={`animate-strip-drift ${paused ? 'paused' : ''} flex gap-8`}
              onMouseEnter={() => setPaused(true)}
              onMouseLeave={() => setPaused(false)}
              onFocus={() => setPaused(true)}
              onBlur={() => setPaused(false)}
            >
              {([...LEXICON, ...LEXICON]).map((item, copyIdx) => (
                <button
                  key={`${copyIdx}-${item.number}-strip`}
                  type="button"
                  onClick={() => openEntry(LEXICON.findIndex((e) => e.key === item.key))}
                  className="flex min-h-[360px] w-[280px] flex-col justify-between gap-2 rounded-card border border-border-strong bg-surface p-6 text-left cursor-dot"
                  aria-hidden="true"
                  tabIndex={-1}
                >
                  <span className="text-[14px] text-accent-text">{item.number}</span>
                  <span className="mt-2 text-[14px] font-medium">{item.greek}</span>
                  <span className="mt-1 text-[12px] text-muted">{item.plain}</span>
                </button>
              ))}
            </div>
          </div>
          <div className="mt-4 flex items-center gap-2">
            <Button variant="outline" onClick={() => setPaused((p) => !p)}>
              {paused ? 'Play' : 'Pause'}
            </Button>
          </div>
        </div>

        {detailOpen && (
          <div className="fixed inset-0 z-10 flex items-center justify-center p-4">
            <button
              type="button"
              aria-label="Close detail"
              onClick={() => setDetailOpen(false)}
              className="absolute inset-0 bg-bg"
            />
            <div className="relative grid w-full max-w-4xl gap-6 rounded-card border border-border-strong bg-surface p-6 md:grid-cols-2">
              <div>
                <span className="text-[14px] text-accent-text">{entry.number}</span>
                <h2 className="text-[24px] font-medium text-fg">{entry.greek}</h2>
                <p className="mt-1 text-[14px] text-muted">{entry.plain}</p>
                <p className="mt-4 text-[14px] text-fg">{entry.meaning}</p>
                <p className="mt-4 text-[14px] text-fg">{entry.inApp}</p>
                <p className="mt-4 text-[14px] font-semibold text-fg">Actions</p>
                <ul className="mt-2 flex flex-col gap-2">
                  {entry.actions.map((action, i) => (
                    <li key={i} className="text-[14px] text-muted">
                      <span className="text-accent-text">{i + 1}.</span>{' '}
                      {action}
                    </li>
                  ))}
                </ul>
                <Button
                  variant="outline"
                  disabled
                  className="mt-4 min-h-[44px]"
                  aria-label="Opens in a later update"
                >
                  Open section
                </Button>
              </div>
              <div className="flex flex-col justify-center gap-4">
                <Button variant="outline" onClick={prev}>
                  Previous
                </Button>
                <Button variant="outline" onClick={next}>
                  Next
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>
    </dialog>
  )
}