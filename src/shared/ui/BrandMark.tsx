import { plain } from '../../i18n/plain'

export function BrandMark() {
  const name = plain['app.name']
  const first = name.slice(0, 1)
  const rest = name.slice(1)

  return (
    <span className="font-display leading-none">
      <span className="text-5xl text-accent-text">{first}</span>
      <span className="text-3xl text-fg">{rest}</span>
    </span>
  )
}
