import { plain } from '../i18n/plain'

export function App() {
  return (
    <main className="min-h-screen bg-bg text-fg font-sans p-6">
      <h1 className="font-display text-3xl text-accent">{plain['app.name']}</h1>
    </main>
  )
}