import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import type { Prediction } from './api'

const STORAGE_KEY = 'agrovision.history.v1'
export type HistoryItem = { id: string; createdAt: string; result: Prediction }
type HistoryValue = {
  items: HistoryItem[]; remember: (result: Prediction) => void; clear: () => void; temporary: boolean
}
const HistoryContext = createContext<HistoryValue | null>(null)

function validEntry(value: unknown): value is HistoryItem {
  if (typeof value !== 'object' || value === null) return false
  const item = value as Partial<HistoryItem>
  return typeof item.id === 'string' && typeof item.createdAt === 'string' &&
    Number.isFinite(Date.parse(item.createdAt)) && typeof item.result?.model_version === 'string' &&
    typeof item.result.prediction?.condition === 'string' && typeof item.result.prediction.crop === 'string' &&
    typeof item.result.prediction.score === 'number' && typeof item.result.uncertain === 'boolean'
}

function initial(): { items: HistoryItem[]; temporary: boolean } {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    const data: unknown = raw ? JSON.parse(raw) : []
    return { items: Array.isArray(data) ? data.filter(validEntry).slice(0, 200) : [], temporary: false }
  } catch {
    return { items: [], temporary: true }
  }
}

export function HistoryProvider({ children }: { children: ReactNode }) {
  const [{ items, temporary }, setHistory] = useState(initial)
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items))
    } catch {
      setHistory(current => current.temporary ? current : { ...current, temporary: true })
    }
  }, [items])

  function remember(result: Prediction) {
    const entry = { id: crypto.randomUUID(), createdAt: new Date().toISOString(), result }
    setHistory(current => ({ ...current, items: [entry, ...current.items].slice(0, 200) }))
  }
  function clear() {
    setHistory(current => ({ ...current, items: [] }))
  }
  return <HistoryContext.Provider value={{ items, remember, clear, temporary }}>{children}</HistoryContext.Provider>
}

export function useHistory() {
  const context = useContext(HistoryContext)
  if (!context) throw new Error('HistoryProvider is required')
  return context
}
