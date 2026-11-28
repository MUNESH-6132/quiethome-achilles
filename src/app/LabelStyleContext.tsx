import { createContext, useContext, useEffect, useState } from 'react'
import type { ReactNode } from 'react'

export type LabelStyle = 'plain' | 'greek'

type LabelStyleValue = {
  labelStyle: LabelStyle
  setLabelStyle: (labelStyle: LabelStyle) => void
}

const LabelStyleContext = createContext<LabelStyleValue | null>(null)

function readLabelStyle(): LabelStyle {
  try {
    return localStorage.getItem('labelStyle') === 'greek' ? 'greek' : 'plain'
  } catch {
    return 'plain'
  }
}

function write(key: string, value: string) {
  try {
    localStorage.setItem(key, value)
  } catch {
    return
  }
}

export function LabelStyleProvider({ children }: { children: ReactNode }) {
  const [labelStyle, setLabelStyle] = useState<LabelStyle>(readLabelStyle)

  useEffect(() => {
    write('labelStyle', labelStyle)
  }, [labelStyle])

  return (
    <LabelStyleContext.Provider value={{ labelStyle, setLabelStyle }}>
      {children}
    </LabelStyleContext.Provider>
  )
}

export function useLabelStyle() {
  const context = useContext(LabelStyleContext)

  if (!context) {
    throw new Error('useLabelStyle must be used inside LabelStyleProvider')
  }

  return context
}