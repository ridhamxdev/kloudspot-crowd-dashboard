import { useSyncExternalStore } from 'react'
import { getTheme, subscribeTheme, type Theme } from '../lib/theme'

/** Current theme; re-renders when it changes. */
export function useTheme(): Theme {
  return useSyncExternalStore(subscribeTheme, getTheme, () => 'light')
}
