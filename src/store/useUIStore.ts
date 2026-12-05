import { create } from 'zustand'
import { currentVersion } from '../data/changelog'

const STORAGE_KEY = 'achilles_last_seen_version'

type UIState = {
  isWhatsNewOpen: boolean
  setWhatsNewOpen: (open: boolean) => void
  closeWhatsNew: () => void
}

export const useUIStore = create<UIState>()((set) => ({
  isWhatsNewOpen: false,
  setWhatsNewOpen: (open) => set({ isWhatsNewOpen: open }),
  closeWhatsNew: () => {
    localStorage.setItem(STORAGE_KEY, currentVersion)
    set({ isWhatsNewOpen: false })
  },
}))
