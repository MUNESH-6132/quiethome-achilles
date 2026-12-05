import { memo } from 'react'

type SaveStatus = 'idle' | 'saving' | 'saved' | 'error'

export const PillowZone = memo(function PillowZone({
  notes,
  onNotesChange,
  metadata,
  saveStatus = 'idle',
  notesId = 'book-notes',
}: {
  notes: string
  onNotesChange: (notes: string) => void
  metadata: Record<string, string>
  saveStatus?: SaveStatus
  notesId?: string
}) {
  const saveLabel =
    saveStatus === 'saving'
      ? 'Saving...'
      : saveStatus === 'saved'
        ? 'Saved ✓'
        : saveStatus === 'error'
          ? 'Not saved'
          : ''

  return (
    <section
      aria-label="Notes and metadata"
      className="p-6 pt-0"
    >
      <div className="mb-3 flex min-h-11 items-center justify-between gap-3">
        <label
          htmlFor={notesId}
          className="text-xs font-semibold uppercase tracking-widest text-muted"
        >
          Notes
        </label>
        <output
          aria-live="polite"
          className={`text-xs text-muted transition-opacity ${
            saveStatus === 'idle' ? 'opacity-0' : 'opacity-100'
          }`}
        >
          {saveLabel}
        </output>
      </div>
      <textarea
        id={notesId}
        aria-label="Notes"
        rows={5}
        value={notes}
        placeholder="Add notes..."
        enterKeyHint="done"
        onChange={(event) => onNotesChange(event.target.value)}
        className="min-h-[120px] w-full resize-none rounded-xl border border-transparent bg-fg/5 p-4 font-sans text-base leading-relaxed text-fg placeholder:text-fg/40 outline-none transition-colors focus:ring-1 focus:ring-fg/30"
      />

      <details className="mt-4">
        <summary className="min-h-11 cursor-pointer py-3 text-xs font-medium text-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus">
          Book details
        </summary>
        <dl className="space-y-2 pb-2 text-xs">
          {Object.entries(metadata).map(([label, value]) => (
            <div
              key={label}
              className="flex items-center justify-between gap-4 py-1"
            >
              <dt className="text-muted">{label}</dt>
              <dd className="break-all text-right text-fg">{value}</dd>
            </div>
          ))}
        </dl>
      </details>
    </section>
  )
})
