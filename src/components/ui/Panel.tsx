import type { CSSProperties, ReactNode } from 'react'
import styles from './Panel.module.scss'

interface PanelProps {
  title?: ReactNode
  /** Right side of the header (legend, badge…). */
  aside?: ReactNode
  children: ReactNode
  className?: string
  /** Position in a staggered entrance sequence. */
  index?: number
}

/** White card used for every dashboard section. */
export function Panel({ title, aside, children, className, index = 0 }: PanelProps) {
  return (
    <section className={`${styles.panel} stagger ${className ?? ''}`} style={{ '--i': index } as CSSProperties}>
      {(title || aside) && (
        <header className={styles.header}>
          {title && <h3 className={styles.title}>{title}</h3>}
          {aside}
        </header>
      )}
      {children}
    </section>
  )
}
