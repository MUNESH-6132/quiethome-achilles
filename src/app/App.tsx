import { useEffect } from 'react'
import { RouterProvider } from 'react-router'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ThemeProvider } from './ThemeContext'
import { LabelStyleProvider } from './LabelStyleContext'
import { AuthProvider, useAuth } from './AuthContext'
import { router } from './router'
import { useAuthStore } from '../store/useAuthStore'
import { useSyncQueue } from '../store/useSyncQueue'
import { IntroSplash } from '../components/IntroSplash'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: 1, refetchOnWindowFocus: false },
  },
})

function AppContent() {
  const showIntro = useAuthStore((state) => state.showIntro)
  const completeIntro = useAuthStore((state) => state.completeIntro)
  const user = useAuthStore((state) => state.user)
  const { enterDemo, exitDemo, loading } = useAuth()

  useEffect(() => {
    if (user) {
      enterDemo()
    } else {
      exitDemo()
    }
  }, [user, enterDemo, exitDemo])

  useEffect(() => {
    function drainQueue() {
      void useSyncQueue.getState().processQueue()
    }

    window.addEventListener('online', drainQueue)
    void useSyncQueue.getState().processQueue()
    return () => window.removeEventListener('online', drainQueue)
  }, [])

  if (showIntro) {
    return <IntroSplash onComplete={completeIntro} />
  }

  if (loading) {
    return <div className="min-h-[100dvh] bg-base" />
  }

  return <RouterProvider router={router} />
}

export function App() {
  return (
    <ThemeProvider>
      <LabelStyleProvider>
        <QueryClientProvider client={queryClient}>
          <AuthProvider>
            <AppContent />
          </AuthProvider>
        </QueryClientProvider>
      </LabelStyleProvider>
    </ThemeProvider>
  )
}
