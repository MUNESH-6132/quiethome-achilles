import { Navigate, Outlet, useLocation } from 'react-router'
import { useAuthOptional } from './AuthContext'
import { isMockMode } from '../shared/supabase/client'

const PUBLIC_PATHS = ['/login', '/signup', '/privacy', '/terms']

export function isPublicPath(pathname: string): boolean {
  return PUBLIC_PATHS.includes(pathname)
}

export function RequireAuth() {
  const auth = useAuthOptional()
  const location = useLocation()

  // No provider means no auth system is mounted (isolated router tests).
  if (!auth) return <Outlet />

  const { session, isDemo, loading } = auth

  if (loading) {
    return <p className="p-6 text-muted">Loading</p>
  }

  // Without a Supabase project there is no account system, so the app runs as a
  // local sandbox and every section stays reachable.
  if (isMockMode) {
    return <Outlet />
  }

  if (!session && !isDemo) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />
  }

  return <Outlet />
}
