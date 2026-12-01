import type { HabitLogRecord, HabitRecord } from './habitsRepo'
import { isoDayOfWeek, shiftDateKey } from './habitsRepo'

const levelClass = [
  'border border-divider/40 bg-surface-raised/40',
  'border border-divider/40 bg-accent-text/20',
  'border border-divider/40 bg-accent-text/40',
  'border border-divider/40 bg-accent-text/60',
  'border border-divider/40 bg-accent-text',
]

const dayLabels = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

export function HabitHeatmap({
  habits,
  logs,
  todayKey,
  weeks = 12,
}: {
  habits: HabitRecord[]
  logs: HabitLogRecord[]
  todayKey: string
  weeks?: number
}) {
  const byDate = new Map<string, number>()
  for (const log of logs) {
    if (log.completed) byDate.set(log.date, (byDate.get(log.date) ?? 0) + 1)
  }

  const todayWeekday = isoDayOfWeek(todayKey)
  const currentWeekStart = shiftDateKey(todayKey, -(todayWeekday - 1))
  const startKey = shiftDateKey(currentWeekStart, -(weeks - 1) * 7)
  const total = habits.length
  const cells = Array.from({ length: weeks * 7 }, (_, index) => {
    const date = shiftDateKey(startKey, index)
    const completed = byDate.get(date) ?? 0
    const future = date > todayKey
    const ratio = total > 0 ? completed / total : 0
    const level = future
      ? 0
      : completed === 0
        ? 0
        : ratio <= 0.25
          ? 1
          : ratio <= 0.5
            ? 2
            : ratio < 1
              ? 3
              : 4
    return { date, completed, future, level }
  })

  return (
    <figure className="flex flex-col gap-3">
      <figcaption className="flex flex-wrap items-center justify-between gap-3">
        <span className="text-sm font-medium text-fg">Last {weeks} weeks</span>
        <span className="flex items-center gap-1 text-xs text-muted">
          <span>Less</span>
          {levelClass.map((className, level) => (
            <span
              key={level}
              aria-hidden="true"
              className={`h-3 w-3 rounded-[2px] ${className}`}
            />
          ))}
          <span>More</span>
        </span>
      </figcaption>

      <p className="sr-only">
        {habits.length === 0
          ? 'No completed days yet.'
          : `${cells.filter((cell) => cell.completed > 0).length} days with completed disciplines across ${weeks} weeks.`}
      </p>

      <div className="grid grid-flow-col grid-rows-7 gap-1 overflow-x-auto" aria-hidden="true">
        {cells.map((cell) => (
          <span
            key={cell.date}
            title={`${cell.date}: ${cell.completed} of ${total} complete`}
            className={`h-3 w-3 rounded-[2px] ${cell.future ? 'border border-divider/20 bg-surface-raised/20' : levelClass[cell.level]}`}
          />
        ))}
      </div>

      <div className="hidden text-xs text-muted sm:flex sm:justify-between">
        <span>{cells[0]?.date}</span>
        <span>{dayLabels[0]} to {dayLabels[6]}</span>
        <span>{todayKey}</span>
      </div>
    </figure>
  )
}
