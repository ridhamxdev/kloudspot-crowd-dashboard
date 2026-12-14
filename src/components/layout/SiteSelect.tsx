import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react'
import { useDashboard } from '../../dashboard/DashboardContext'
import { Skeleton } from '../ui/Skeleton'
import { PinIcon } from './icons'
import styles from './SiteSelect.module.scss'

/**
 * Site (location) picker in the top bar.
 *
 * A custom listbox rather than a native <select>, so each option can show the
 * city, country and timezone. It follows the WAI-ARIA "select-only combobox"
 * pattern: ↑/↓/Home/End move, Enter/Space choose, Escape or Tab closes, and
 * clicking outside closes.
 */
export function SiteSelect() {
  const { sites, site, setSite, sitesLoading, sitesError, reloadSites } = useDashboard()
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const rootRef = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const listRef = useRef<HTMLUListElement>(null)
  const listId = useId()

  // Close on any pointer press outside the picker.
  useEffect(() => {
    if (!open) return
    const onDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('pointerdown', onDown)
    return () => document.removeEventListener('pointerdown', onDown)
  }, [open])

  if (sitesLoading && !sites.length) return <Skeleton width={220} height={40} />
  if (sitesError)
    return (
      <button type="button" className={styles.retry} onClick={reloadSites}>
        Couldn’t load sites · Retry
      </button>
    )

  const selectedIndex = Math.max(
    0,
    sites.findIndex((s) => s.siteId === site?.siteId),
  )

  function openList() {
    setActive(selectedIndex)
    setOpen(true)
    // Focus the list after it renders so keyboard navigation works immediately.
    requestAnimationFrame(() => listRef.current?.focus())
  }

  function choose(index: number) {
    const next = sites[index]
    if (next && next.siteId !== site?.siteId) setSite(next.siteId)
    setOpen(false)
    buttonRef.current?.focus()
  }

  function onButtonKey(e: KeyboardEvent) {
    if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(e.key)) {
      e.preventDefault()
      openList()
    }
  }

  function onListKey(e: KeyboardEvent) {
    const last = sites.length - 1
    const moves: Record<string, () => void> = {
      ArrowDown: () => setActive((i) => Math.min(last, i + 1)),
      ArrowUp: () => setActive((i) => Math.max(0, i - 1)),
      Home: () => setActive(0),
      End: () => setActive(last),
      Enter: () => choose(active),
      ' ': () => choose(active),
      Escape: () => {
        setOpen(false)
        buttonRef.current?.focus()
      },
    }
    if (e.key === 'Tab') return setOpen(false)
    const move = moves[e.key]
    if (move) {
      e.preventDefault()
      move()
    }
  }

  return (
    <div ref={rootRef} className={styles.root}>
      <button
        ref={buttonRef}
        type="button"
        className={`${styles.trigger} ${open ? styles.triggerOpen : ''}`}
        onClick={() => (open ? setOpen(false) : openList())}
        onKeyDown={onButtonKey}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        aria-label={`Site: ${site?.name ?? 'none'}`}
      >
        <span className={styles.pin}>
          <PinIcon />
        </span>
        <span className={styles.label}>
          <span className={styles.name}>{site?.name}</span>
          {site && (
            <span className={styles.meta}>
              {site.city}, {site.country}
            </span>
          )}
        </span>
        <svg className={styles.chevron} viewBox="0 0 24 24" width="16" height="16" aria-hidden>
          <path d="m6 9 6 6 6-6" fill="none" stroke="currentColor" strokeWidth="2" />
        </svg>
      </button>

      {open && (
        <ul
          ref={listRef}
          id={listId}
          className={styles.list}
          role="listbox"
          tabIndex={-1}
          aria-label="Choose a site"
          aria-activedescendant={`${listId}-${active}`}
          onKeyDown={onListKey}
        >
          <li className={styles.heading} role="presentation">
            Sites ({sites.length})
          </li>
          {sites.map((s, i) => {
            const selected = s.siteId === site?.siteId
            return (
              <li
                key={s.siteId}
                id={`${listId}-${i}`}
                role="option"
                aria-selected={selected}
                className={`${styles.option} ${i === active ? styles.active : ''}`}
                onPointerEnter={() => setActive(i)}
                onClick={() => choose(i)}
              >
                <span className={styles.optionPin}>
                  <PinIcon />
                </span>
                <span className={styles.optionText}>
                  <span className={styles.name}>{s.name}</span>
                  <span className={styles.meta}>
                    {s.city}, {s.country} · {s.timezone}
                  </span>
                </span>
                {selected && (
                  <svg className={styles.check} viewBox="0 0 24 24" width="18" height="18" aria-hidden>
                    <path d="m5 12 5 5 9-10" fill="none" stroke="currentColor" strokeWidth="2.2" />
                  </svg>
                )}
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
