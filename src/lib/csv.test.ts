import { describe, expect, it } from 'vitest'
import { escapeCell, toCsv } from './csv'

describe('escapeCell', () => {
  it('leaves plain values alone', () => {
    expect(escapeCell('Alice')).toBe('Alice')
    expect(escapeCell(42)).toBe('42')
    expect(escapeCell(null)).toBe('')
  })

  it('quotes commas, quotes and newlines', () => {
    expect(escapeCell('Smith, Jr.')).toBe('"Smith, Jr."')
    expect(escapeCell('say "hi"')).toBe('"say ""hi"""')
    expect(escapeCell('a\nb')).toBe('"a\nb"')
  })

  it('neutralises spreadsheet formulas in text', () => {
    expect(escapeCell('=HYPERLINK("x")')).toBe('"\'=HYPERLINK(""x"")"')
    expect(escapeCell('+1')).toBe("'+1")
    expect(escapeCell('@cmd')).toBe("'@cmd")
    expect(escapeCell(-5)).toBe('-5') // real numbers stay numbers
  })
})

describe('toCsv', () => {
  it('joins header and rows with CRLF', () => {
    expect(toCsv(['a', 'b'], [[1, 'x,y']])).toBe('a,b\r\n1,"x,y"')
  })
})
