import { createContext, useContext, useEffect, useState } from 'react'
import type { ReactNode } from 'react'

export type LabelStyle = 'plain' | 'greek'

type LabelStyleValue = {
  labelStyle: LabelStyle
  setLabelStyle: (labelStyle: LabelStyle) => void
  lexiconOpen: boolean
  openLexicon: () => void
  closeLexicon: () => void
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

function readSeen(): boolean {
  try {
    return localStorage.getItem('greekLexiconSeen') === '1'
  } catch {
    return false
  }
}

export function LabelStyleProvider({ children }: { children: ReactNode }) {
  const [labelStyle, setLabelStyleState] = useState<LabelStyle>(readLabelStyle)
  const [lexiconOpen, setLexiconOpen] = useState(false)

  function setLabelStyle(next: LabelStyle) {
    setLabelStyleState(next)
    if (next === 'greek' && !readSeen()) {
      setLexiconOpen(true)
    }
  }

  function openLexicon() {
    setLexiconOpen(true)
  }

  function closeLexicon() {
    setLexiconOpen(false)
    write('greekLexiconSeen', '1')
  }

  useEffect(() => {
    write('labelStyle', labelStyle)
  }, [labelStyle])

  return (
    <LabelStyleContext.Provider
      value={{ labelStyle, setLabelStyle, lexiconOpen, openLexicon, closeLexicon }}
    >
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