type Option<T extends string> = { value: T; label: string }

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  'aria-label': ariaLabel,
}: {
  options: Option<T>[]
  value: T
  onChange: (value: T) => void
  'aria-label': string
}) {
  return (
    <div
      role="radiogroup"
      aria-label={ariaLabel}
      className="inline-flex rounded-full border border-border-strong overflow-hidden"
    >
      {options.map((opt) => {
        const isSelected = opt.value === value
        return (
          // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role
          <button type="button" role="radio"
            key={opt.value}
            aria-checked={isSelected}
            onClick={() => onChange(opt.value)}
            className={`inline-flex min-h-[44px] items-center px-5 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus ${
              isSelected
                ? 'bg-fg text-bg'
                : 'bg-transparent text-muted hover:text-fg'
            }`}
          >
            {opt.label}
          </button>
        )
      })}
    </div>
  )
}