import { useLabelStyle } from '../app/LabelStyleContext'
import { plain } from './plain'
import { greek } from './greek'
import type { LabelKey } from './plain'

export function useLabel() {
  const { labelStyle } = useLabelStyle()
  const labels = labelStyle === 'greek' ? greek : plain

  return function label(key: LabelKey): string {
    return labels[key]
  }
}
