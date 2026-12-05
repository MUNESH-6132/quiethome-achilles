import { create } from 'zustand'
import { createJSONStorage, persist, type StateStorage } from 'zustand/middleware'
import { createDemoData, demoData } from '../data/demoData'

type AuthUser = {
  email: string
}

type PersistedAuthState = {
  user: AuthUser | null
}

type AuthState = {
  user: AuthUser | null
  showIntro: boolean
  isDemoMode: boolean
  isDemoBannerVisible: boolean
  demoData: typeof demoData
  triggerIntro: () => void
  completeIntro: () => void
  login: (email: string) => void
  loginDemo: () => void
  logout: () => void
  dismissDemoBanner: () => void
}

let suppressDemoStorageWrites = false

const authStorage: StateStorage = {
  getItem: (name) => localStorage.getItem(name),
  setItem: (name, value) => {
    if (!suppressDemoStorageWrites) localStorage.setItem(name, value)
  },
  removeItem: (name) => {
    if (!suppressDemoStorageWrites) localStorage.removeItem(name)
  },
}

export const useAuthStore = create<AuthState>()(
  persist<AuthState, [], [], PersistedAuthState>(
    (set, get) => ({
      user: null,
      showIntro: true,
      isDemoMode: false,
      isDemoBannerVisible: true,
      demoData: createDemoData(),
      triggerIntro: () => set({ showIntro: true }),
      completeIntro: () => set({ showIntro: false }),
      login: (email) => {
        const normalizedEmail = email.trim()
        if (!normalizedEmail) throw new Error('Email is required.')
        suppressDemoStorageWrites = false
        set({
          user: { email: normalizedEmail },
          isDemoMode: false,
          isDemoBannerVisible: true,
          demoData: createDemoData(),
        })
      },
      loginDemo: () => {
        suppressDemoStorageWrites = true
        set({
          user: { email: 'demo@local' },
          isDemoMode: true,
          isDemoBannerVisible: true,
          demoData: createDemoData(),
        })
      },
      logout: () => {
        suppressDemoStorageWrites = get().isDemoMode
        set({
          user: null,
          isDemoMode: false,
          isDemoBannerVisible: true,
          demoData: createDemoData(),
        })
      },
      dismissDemoBanner: () => set({ isDemoBannerVisible: false }),
    }),
    {
      name: 'achilles-auth',
      storage: createJSONStorage(() => authStorage),
      partialize: (state) => ({
        user: state.isDemoMode ? null : state.user,
      }),
    },
  ),
)
