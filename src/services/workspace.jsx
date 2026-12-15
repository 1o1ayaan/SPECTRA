import { createContext, useContext, useState, useEffect } from 'react'
import { useSearchParams, useLocation } from 'react-router-dom'
export const Workspace = createContext(null)
export const useW = () => useContext(Workspace)
export function useTab(tabs) {
  const [params, set] = useSearchParams(),
    location = useLocation()
  return [
    tabs.includes(params.get('tab')) ? params.get('tab') : tabs[0],
    (tab) => set({ tab }, { state: location.state }),
  ]
}
const cache = {}
export function useMemory(key, initial) {
  const [v, set] = useState(() => cache[key] ?? initial)
  useEffect(() => {
    cache[key] = v
  }, [v, key])
  return [v, set]
}
export function useFilter(key) {
  const [filters, set] = useMemory(key, {})
  return [filters, (k, v) => set((old) => ({ ...old, [k]: v })), set]
}
