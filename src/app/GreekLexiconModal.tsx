import { useEffect, useRef, useState } from 'react'
import type { WheelEvent } from 'react'
import { greekLexicon } from '../i18n/lexicon'
import { useLabel } from '../i18n/useLabel'
import { Button } from '../shared/ui/Button'
import { PageTitle } from '../shared/ui/PageTitle'

const R = 780
const STEP = 12
const VISIBLE = 3
const CYCLE_MS = 4000

const DOT_CURSOR =
  "cursor-[url('data:image/svg+xml,<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"16\" height=\"16\" viewBox=\"0 0 16 16\"><circle cx=\"8\" cy=\"8\" r=\"4\" fill=\"currentColor\"/></svg>')_8_8,_pointer]"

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
  const touchStart = useRef<number | null>(null)
  const entry = greekLexicon[active]

  useEffect(() => {
    if (!open) return
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        if (detailOpen) setDetailOpen(false)
        else onClose()
      }
      if (event.key === 'ArrowLeft') {
        setActive((v) => (v - 1 + greekLexicon.length) % greekLexicon.length)
      }
      if (event.key === 'ArrowRight') {
        setActive((v) => (v + 1) % greekLexicon.length)
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open, onClose, detailOpen])

  useEffect(() => {
    if (!open || detailOpen || paused) return
    const id = window.setInterval(() => {
      setActive((v) => (v + 1) % greekLexicon.length)
    }, CYCLE_MS)
    return () => window.clearInterval(id)
  }, [open, detailOpen, paused])

  if (!open || !entry) return null

  function prev() {
    setActive((v) => (v - 1 + greekLexicon.length) % greekLexicon.length)
  }

  function next() {
    setActive((v) => (v + 1) % greekLexicon.length)
  }

  function onWheel(event: WheelEvent<HTMLDivElement>) {
    if (Math.abs(event.deltaY) < 8) return
    if (event.deltaY > 0) next()
    else prev()
  }

  function onTouchStart(event: React.TouchEvent<HTMLDivElement>) {
    touchStart.current = event.touches[0]?.clientX ?? null
  }

  function onTouchEnd(event: React.TouchEvent<HTMLDivElement>) {
    const start = touchStart.current
    touchStart.current = null
    if (start === null) return
    const end = event.changedTouches[0]?.clientX ?? start
    const dx = end - start
    if (Math.abs(dx) < 40) return
    if (dx < 0) next()
    else prev()
  }

  return (
    <div
      // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- full viewport overlay must stay a div
      role="dialog"
      aria-modal="true"
      aria-label={label('lexicon.title')}
      className="fixed inset-0 z-50 flex flex-col overflow-y-auto bg-bg text-fg"
    >
      <div className="mx-auto w-full max-w-6xl px-4 py-6 md:px-8">
        <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
          <div className="flex items-start gap-4">
            <Button variant="outline" onClick={onClose}>
              {label('lexicon.close')}
            </Button>
            <div>
              <PageTitle>{label('lexicon.title')}</PageTitle>
              <p className="mt-1 text-sm text-muted">{label('lexicon.subtitle')}</p>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-1 md:max-w-md">
            {greekLexicon.map((item, index) => (
              <button
                key={item.greek}
                type="button"
                onClick={() => setActive(index)}
                aria-current={index === active ? 'true' : undefined}
                className={`min-h-[44px] px-2 py-1 text-left text-xs transition-colors ${
                  index === active ? 'text-accent-text' : 'text-muted hover:text-fg'
                }`}
              >
                <span className="block text-[10px] opacity-60">{item.index}</span>
                <span className="block font-medium">{item.greek}</span>
                <span className="block opacity-70">{item.plain}</span>
              </button>
            ))}
          </div>
        </div>

        <div
          className="relative mt-6"
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
        >
          <div
            className="relative mx-auto hidden h-[520px] w-full max-w-6xl overflow-hidden md:block"
            onWheel={onWheel}
          >
            {greekLexicon.map((item, index) => {
              const delta = index - active
              if (Math.abs(delta) > VISIBLE) return null
              const angle = delta * STEP
              const rad = (angle * Math.PI) / 180
              const x = Math.sin(rad) * R
              const y = 90 - (1 - Math.cos(rad)) * R
              const rotate = -angle
              const isCenter = index === active
              return (
                <button
                  key={item.greek}
                  type="button"
                  onClick={() => (isCenter ? setDetailOpen(true) : setActive(index))}
                  aria-label={isCenter ? `Open ${item.greek}` : `Center ${item.greek}`}
                  className={`absolute left-1/2 top-1/2 -ml-[144px] -mt-[210px] flex h-[420px] w-72 flex-col overflow-hidden rounded-card border bg-bg text-left transition-transform duration-500 ease-out motion-reduce:transform-none ${DOT_CURSOR} ${
                    isCenter ? 'border-border-strong' : 'border-divider'
                  }`}
                  style={{ transform: `translate(${x}px, ${y}px) rotate(${rotate}deg)` }}
                >
                  <img
                    src={item.image}
                    alt={item.imageAlt}
                    className="h-56 w-full object-cover"
                  />
                  <div className="flex flex-1 flex-col justify-between p-4">
                    <div>
                      <span className="block text-[10px] uppercase tracking-[0.2em] text-muted">
                        {item.index}
                      </span>
                      <span className="mt-1 block text-xl font-medium text-fg">
                        {item.greek}
                      </span>
                      <span className="block text-xs text-muted">{item.plain}</span>
                    </div>
                    <span className="block text-xs text-muted">{item.doctrine}</span>
                  </div>
                </button>
              )
            })}
          </div>

          <div
            className="mt-2 flex snap-x snap-mandatory gap-3 overflow-x-auto pb-2 md:hidden"
            onTouchStart={onTouchStart}
            onTouchEnd={onTouchEnd}
          >
            {greekLexicon.map((item, index) => (
              <button
                key={item.greek}
                type="button"
                onClick={() => setActive(index)}
                className={`flex min-h-[44px] min-w-[220px] shrink-0 snap-center flex-col overflow-hidden rounded-card border bg-bg text-left ${DOT_CURSOR} ${
                  index === active ? 'border-border-strong' : 'border-divider'
                }`}
              >
                <img
                  src={item.image}
                  alt={item.imageAlt}
                  className="h-32 w-full object-cover"
                />
                <span className="p-3">
                  <span className="block text-sm font-medium text-fg">{item.greek}</span>
                  <span className="block text-xs text-muted">{item.plain}</span>
                </span>
              </button>
            ))}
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
            <div className="relative grid w-full max-w-4xl gap-6 rounded-card border border-border-strong bg-bg p-6 md:grid-cols-2">
              <figure>
                <img
                  src={entry.image}
                  alt={entry.imageAlt}
                  className="w-full rounded-card border border-divider"
                />
                <figcaption className="mt-2 text-xs text-muted">
                  Plate {entry.index}. {entry.greek}, {entry.meaning.toLowerCase()}.
                </figcaption>
              </figure>
              <div>
                <span className="block text-[10px] uppercase tracking-[0.2em] text-muted">
                  {entry.index}
                </span>
                <h2 className="mt-1 text-3xl font-medium text-fg">{entry.greek}</h2>
                <p className="text-sm text-muted">{entry.plain}</p>
                <p className="mt-4 text-sm text-fg">{entry.doctrine}</p>
                <p className="mt-3 text-sm text-muted">{entry.thinker}</p>
                <blockquote className="mt-4 border-l-2 border-accent pl-3 text-sm text-fg">
                  {entry.quote}
                </blockquote>
                <p className="mt-4 text-sm text-muted">{entry.practice}</p>
                <p className="mt-2 text-sm text-muted">{entry.note}</p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
