import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import type { Site } from '../../api/types'
import { SiteSelect } from './SiteSelect'

const sites: Site[] = [
  { siteId: 'a', name: 'Dubai Mall', city: 'Dubai', country: 'UAE', timezone: 'Asia/Dubai', zones: [] },
  { siteId: 'b', name: 'Phoenix Marketcity', city: 'Bengaluru', country: 'India', timezone: 'Asia/Kolkata', zones: [] },
]
const setSite = vi.fn()

vi.mock('../../dashboard/DashboardContext', () => ({
  useDashboard: () => ({ sites, site: sites[0], setSite, sitesLoading: false, sitesError: null, reloadSites: vi.fn() }),
}))

describe('SiteSelect', () => {
  it('shows the current site and its location', () => {
    render(<SiteSelect />)
    expect(screen.getByRole('button', { name: 'Site: Dubai Mall' })).toHaveTextContent('Dubai, UAE')
  })

  it('is fully keyboard operable', async () => {
    render(<SiteSelect />)
    screen.getByRole('button', { name: /site:/i }).focus()
    await userEvent.keyboard('{ArrowDown}')
    const list = await screen.findByRole('listbox')
    expect(screen.getByRole('option', { name: /dubai mall/i })).toHaveAttribute('aria-selected', 'true')
    list.focus()
    await userEvent.keyboard('{ArrowDown}{Enter}')
    expect(setSite).toHaveBeenCalledWith('b')
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
  })

  it('closes on Escape without changing the site', async () => {
    setSite.mockClear()
    render(<SiteSelect />)
    await userEvent.click(screen.getByRole('button', { name: /site:/i }))
    screen.getByRole('listbox').focus()
    await userEvent.keyboard('{Escape}')
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
    expect(setSite).not.toHaveBeenCalled()
  })
})
