import { pageItems } from '../../lib/format'
import styles from './Pagination.module.scss'

interface Props {
  page: number
  totalPages: number
  onChange: (page: number) => void
  disabled?: boolean
}

/** Numbered pagination with ellipses: ‹ 1 2 3 … 500 › */
export function Pagination({ page, totalPages, onChange, disabled }: Props) {
  if (totalPages <= 1) return null
  return (
    <nav className={styles.pagination} aria-label="Pagination">
      <button
        type="button"
        className={styles.arrow}
        onClick={() => onChange(page - 1)}
        disabled={disabled || page <= 1}
        aria-label="Previous page"
      >
        ‹
      </button>
      {pageItems(page, totalPages).map((item, i) =>
        item === '…' ? (
          <span key={`gap-${i}`} className={styles.gap} aria-hidden>
            …
          </span>
        ) : (
          <button
            key={item}
            type="button"
            className={`${styles.page} ${item === page ? styles.current : ''}`}
            onClick={() => onChange(item)}
            disabled={disabled}
            aria-current={item === page ? 'page' : undefined}
            aria-label={`Page ${item}`}
          >
            {item}
          </button>
        ),
      )}
      <button
        type="button"
        className={styles.arrow}
        onClick={() => onChange(page + 1)}
        disabled={disabled || page >= totalPages}
        aria-label="Next page"
      >
        ›
      </button>
    </nav>
  )
}
