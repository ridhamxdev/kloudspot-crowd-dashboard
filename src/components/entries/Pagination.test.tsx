import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { Pagination } from './Pagination'

describe('Pagination', () => {
  it('marks the current page and disables "previous" on page 1', () => {
    render(<Pagination page={1} totalPages={5} onChange={() => {}} />)
    expect(screen.getByRole('button', { name: 'Page 1' })).toHaveAttribute('aria-current', 'page')
    expect(screen.getByRole('button', { name: 'Previous page' })).toBeDisabled()
  })

  it('reports the requested page', async () => {
    const onChange = vi.fn()
    render(<Pagination page={1} totalPages={500} onChange={onChange} />)
    await userEvent.click(screen.getByRole('button', { name: 'Next page' }))
    await userEvent.click(screen.getByRole('button', { name: 'Page 500' }))
    expect(onChange.mock.calls).toEqual([[2], [500]])
  })

  it('renders nothing for a single page', () => {
    const { container } = render(<Pagination page={1} totalPages={1} onChange={() => {}} />)
    expect(container).toBeEmptyDOMElement()
  })
})
