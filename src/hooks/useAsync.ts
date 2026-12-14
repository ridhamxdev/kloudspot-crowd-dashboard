import { useCallback, useEffect, useState } from 'react'
import { errorMessage } from '../api/client'

export interface AsyncState<T> {
  /** Latest successful result. Kept while a newer request loads, so the UI can dim instead of blank. */
  data: T | undefined
  error: string | null
  loading: boolean
  /** Re-runs the request with the same inputs (used by "Retry" buttons). */
  reload: () => void
}

type Key = string | number | boolean | null | undefined

/**
 * Runs `fn` whenever `deps` change and tracks loading / error / data.
 *
 * - The previous request is aborted on change or unmount, so a slow response
 *   for an old site or date can never overwrite newer data.
 * - `deps` are primitives (ids, dates, page numbers); they form a request key,
 *   and `loading` simply means "the latest key hasn't settled yet".
 * - Pass `enabled: false` to skip (e.g. until a site is selected).
 */
export function useAsync<T>(fn: (signal: AbortSignal) => Promise<T>, deps: Key[], enabled = true): AsyncState<T> {
  const [attempt, setAttempt] = useState(0)
  const key = JSON.stringify([...deps, attempt])
  const [settled, setSettled] = useState<{ key: string | null; data?: T; error: string | null }>({
    key: null,
    error: null,
  })

  useEffect(() => {
    if (!enabled) return
    const controller = new AbortController()
    fn(controller.signal).then(
      (data) => {
        if (!controller.signal.aborted) setSettled({ key, data, error: null })
      },
      (err: unknown) => {
        if (!controller.signal.aborted) setSettled((prev) => ({ key, data: prev.data, error: errorMessage(err) }))
      },
    )
    return () => controller.abort()
    // `fn` is an inline closure re-created every render; its inputs are captured by `key`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, enabled])

  const reload = useCallback(() => setAttempt((n) => n + 1), [])
  const current = settled.key === key
  return {
    data: settled.data,
    error: current ? settled.error : null,
    loading: enabled && !current,
    reload,
  }
}
