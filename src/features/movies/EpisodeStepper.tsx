import { Button } from '../../shared/ui/Button'

export type EpisodePosition = {
  season: number
  episode: number
}

export function EpisodeStepper({
  season,
  episode,
  onChange,
}: {
  season: number
  episode: number
  onChange: (next: EpisodePosition) => void
}) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:gap-8">
      <div className="flex items-center gap-2">
        <span className="text-sm font-medium text-fg">Season</span>
        <Button
          variant="outline"
          aria-label="Decrease season"
          className="min-w-[44px] px-0"
          disabled={season <= 1}
          onClick={() => onChange({ season: Math.max(1, season - 1), episode })}
        >
          <span aria-hidden="true">-</span>
        </Button>
        <span
          aria-live="polite"
          className="min-w-[2ch] text-center text-sm text-fg"
        >
          {season}
        </span>
        <Button
          variant="outline"
          aria-label="Increase season"
          className="min-w-[44px] px-0"
          onClick={() => onChange({ season: season + 1, episode })}
        >
          <span aria-hidden="true">+</span>
        </Button>
      </div>

      <div className="flex items-center gap-2">
        <span className="text-sm font-medium text-fg">Episode</span>
        <Button
          variant="outline"
          aria-label="Decrease episode"
          className="min-w-[44px] px-0"
          disabled={episode <= 0}
          onClick={() => onChange({ season, episode: Math.max(0, episode - 1) })}
        >
          <span aria-hidden="true">-</span>
        </Button>
        <span
          aria-live="polite"
          className="min-w-[2ch] text-center text-sm text-fg"
        >
          {episode}
        </span>
        <Button
          variant="outline"
          aria-label="Increase episode"
          className="min-w-[44px] px-0"
          onClick={() => onChange({ season, episode: episode + 1 })}
        >
          <span aria-hidden="true">+</span>
        </Button>
      </div>
    </div>
  )
}
