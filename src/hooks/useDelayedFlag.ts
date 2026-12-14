import { useEffect, useState } from 'react'

/**
 * True once `active` has stayed true for `delayMs`. Used to show a
 * "this is taking a while" hint only for genuinely slow loads, never flashing it.
 */
export function useDelayedFlag(active: boolean, delayMs: number): boolean {
  const [elapsed, setElapsed] = useState(false)
  useEffect(() => {
    if (!active) return
    const id = window.setTimeout(() => setElapsed(true), delayMs)
    return () => {
      window.clearTimeout(id)
      setElapsed(false)
    }
  }, [active, delayMs])
  return active && elapsed
}
