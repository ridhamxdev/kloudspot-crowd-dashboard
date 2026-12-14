import type { ReactNode } from 'react'
import styles from './StateMessage.module.scss'

interface StateMessageProps {
  tone?: 'empty' | 'error'
  title: string
  children?: ReactNode
  action?: { label: string; onClick: () => void }
}

/** Empty and error states, always with a way forward when there is one. */
export function StateMessage({ tone = 'empty', title, children, action }: StateMessageProps) {
  return (
    <div className={`${styles.state} ${styles[tone]}`} role={tone === 'error' ? 'alert' : 'status'}>
      <span className={styles.icon} aria-hidden>
        {tone === 'error' ? '!' : '∅'}
      </span>
      <p className={styles.title}>{title}</p>
      {children && <p className={styles.body}>{children}</p>}
      {action && (
        <button type="button" className={styles.action} onClick={action.onClick}>
          {action.label}
        </button>
      )}
    </div>
  )
}
