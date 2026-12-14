import type { CSSProperties } from 'react'
import styles from './Skeleton.module.scss'

/** Shimmering placeholder shown while data loads. Hidden from screen readers. */
export function Skeleton({
  width = '100%',
  height = 16,
  style,
}: {
  width?: number | string
  height?: number | string
  style?: CSSProperties
}) {
  return <span aria-hidden className={styles.skeleton} style={{ width, height, ...style }} />
}
