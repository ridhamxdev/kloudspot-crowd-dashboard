/**
 * CSV export helpers.
 *
 * - RFC 4180 quoting: fields with commas, quotes or newlines are quoted, and
 *   quotes are doubled.
 * - Formula-injection guard: a cell starting with = + - @ (or tab/CR) is
 *   prefixed with `'`, so spreadsheet apps show it as text instead of running it.
 * - A UTF-8 byte-order mark lets Excel read non-ASCII names correctly.
 */

export type Cell = string | number | null | undefined

export function escapeCell(value: Cell): string {
  if (value == null) return ''
  let s = String(value)
  if (typeof value === 'string' && /^[=+\-@\t\r]/.test(s)) s = `'${s}`
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

export function toCsv(header: string[], rows: Cell[][]): string {
  return [header, ...rows].map((r) => r.map(escapeCell).join(',')).join('\r\n')
}

/** Triggers a browser download of `csv` as `filename`. */
export function downloadCsv(filename: string, csv: string) {
  const blob = new Blob(['﻿', csv], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = Object.assign(document.createElement('a'), { href: url, download: filename })
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}
