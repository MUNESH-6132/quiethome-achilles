import { RouterProvider } from 'react-router'
import { ThemeProvider } from './ThemeContext'
import { LabelStyleProvider } from './LabelStyleContext'
import { router } from './router'

export function App() {
  return (
    <ThemeProvider>
      <LabelStyleProvider>
        <RouterProvider router={router} />
      </LabelStyleProvider>
    </ThemeProvider>
  )
}
