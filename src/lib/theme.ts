/**
 * Light/dark theme as a tiny external store on `<html data-theme>`.
 *
 * The initial value is applied by an inline script in index.html before React
 * loads (saved choice, else the OS preference), so the page never flashes the
 * wrong theme. React reads it through `useTheme` (useSyncExternalStore).
 */

export type Theme = 'light' | 'dark'

export const THEME_KEY = 'cms.theme'
const listeners = new Set<() => void>()

export function getTheme(): Theme {
  return document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light'
}

export function setTheme(theme: Theme) {
  const root = document.documentElement
  // Cross-fade colours for this switch only (see `.theme-transition` in global.scss).
  root.classList.add('theme-transition')
  root.dataset.theme = theme
  localStorage.setItem(THEME_KEY, theme)
  listeners.forEach((l) => l())
  window.setTimeout(() => root.classList.remove('theme-transition'), 400)
}

export function subscribeTheme(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}
