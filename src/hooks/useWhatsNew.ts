import { useCallback, useState } from 'react'
import { currentVersion } from '../data/releaseNotes'

const STORAGE_KEY = 'achilles_last_seen_version'

export function useWhatsNew() {
  const [showWhatsNew, setShowWhatsNew] = useState(
    () => localStorage.getItem(STORAGE_KEY) !== currentVersion,
  )

  const dismissWhatsNew = useCallback(() => {
    localStorage.setItem(STORAGE_KEY, currentVersion)
    setShowWhatsNew(false)
  }, [])

  return { showWhatsNew, dismissWhatsNew }
}
