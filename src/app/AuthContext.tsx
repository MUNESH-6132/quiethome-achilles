import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import type { Session, User } from '@supabase/supabase-js'
import { getSupabaseClient } from '../shared/supabase/client'
import { DEMO_USER_ID } from '../data/demoData'

export type ProfileStatus = 'unknown' | 'missing' | 'incomplete' | 'ready'

export type DemoUser = {
  kind: 'demo'
  id: string
  email: string
}

type AuthValue = {
  session: Session | null
  user: User | null
  demoUser: DemoUser | null
  profileStatus: ProfileStatus
  isDemo: boolean
  loading: boolean
  signInWithEmail: (email: string, password: string) => Promise<void>
  signUpWithEmail: (email: string, password: string) => Promise<void>
  signInWithGoogle: () => Promise<void>
  signOut: () => Promise<void>
  enterDemo: () => void
  exitDemo: () => void
}

const AuthContext = createContext<AuthValue | null>(null)

const DEMO_USER: DemoUser = {
  kind: 'demo',
  id: DEMO_USER_ID,
  email: 'demo@local',
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [demoUser, setDemoUser] = useState<DemoUser | null>(null)
  const [profileStatus, setProfileStatus] = useState<ProfileStatus>('unknown')
  const [loading, setLoading] = useState(() => getSupabaseClient() !== null)

  useEffect(() => {
    const client = getSupabaseClient()
    if (!client) return

    let cancelled = false

    client.auth
      .getSession()
      .then(({ data }) => {
        if (cancelled) return
        setSession(data.session)
        setProfileStatus(data.session ? 'ready' : 'unknown')
      })
      .catch(() => {
        if (cancelled) return
        setProfileStatus('unknown')
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    const { data: subscription } = client.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession)
      setProfileStatus(nextSession ? 'ready' : 'unknown')
    })

    return () => {
      cancelled = true
      subscription.subscription.unsubscribe()
    }
  }, [])

  const signInWithEmail = useCallback(async (email: string, password: string) => {
    const client = getSupabaseClient()
    if (!client) throw new Error('Supabase is not configured.')
    const { error } = await client.auth.signInWithPassword({ email, password })
    if (error) throw error
  }, [])

  const signUpWithEmail = useCallback(async (email: string, password: string) => {
    const client = getSupabaseClient()
    if (!client) throw new Error('Supabase is not configured.')
    const { error } = await client.auth.signUp({ email, password })
    if (error) throw error
  }, [])

  const signInWithGoogle = useCallback(async () => {
    const client = getSupabaseClient()
    if (!client) throw new Error('Supabase is not configured.')
    const { error } = await client.auth.signInWithOAuth({ provider: 'google' })
    if (error) throw error
  }, [])

  const signOut = useCallback(async () => {
    const client = getSupabaseClient()
    if (client) {
      const { error } = await client.auth.signOut()
      if (error) throw error
    }
    setSession(null)
    setDemoUser(null)
    setProfileStatus('unknown')
  }, [])

  const enterDemo = useCallback(() => {
    setDemoUser(DEMO_USER)
    setProfileStatus('ready')
  }, [])

  const exitDemo = useCallback(() => {
    setDemoUser(null)
    setProfileStatus('unknown')
  }, [])

  const value = useMemo<AuthValue>(
    () => ({
      session,
      user: session?.user ?? null,
      demoUser,
      profileStatus,
      isDemo: demoUser !== null,
      loading,
      signInWithEmail,
      signUpWithEmail,
      signInWithGoogle,
      signOut,
      enterDemo,
      exitDemo,
    }),
    [
      session,
      demoUser,
      profileStatus,
      loading,
      signInWithEmail,
      signUpWithEmail,
      signInWithGoogle,
      signOut,
      enterDemo,
      exitDemo,
    ],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used inside AuthProvider')
  }
  return context
}

// For chrome that must render even when mounted outside the provider, such as
// isolated router tests. Feature code should use useAuth.
export function useAuthOptional(): AuthValue | null {
  return useContext(AuthContext)
}
