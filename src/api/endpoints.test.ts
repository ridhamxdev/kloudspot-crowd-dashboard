import { beforeEach, describe, expect, it, vi } from 'vitest'
import { api } from './client'
import { clearAnalyticsCache, getFootfall } from './endpoints'

const q = { siteId: 's1', fromUtc: 0, toUtc: 1 }

beforeEach(() => {
  clearAnalyticsCache()
  vi.restoreAllMocks()
})

describe('analytics request cache', () => {
  it('shares one request between identical concurrent calls', async () => {
    const post = vi.spyOn(api, 'post').mockResolvedValue({ data: { footfall: 7 } })
    const [a, b] = await Promise.all([getFootfall(q), getFootfall(q)])
    expect(a).toEqual({ footfall: 7 })
    expect(b).toBe(a)
    expect(post).toHaveBeenCalledTimes(1)
  })

  it('does not cache failures, so a retry hits the server again', async () => {
    const post = vi
      .spyOn(api, 'post')
      .mockRejectedValueOnce(new Error('timeout'))
      .mockResolvedValueOnce({ data: { footfall: 3 } })
    await expect(getFootfall(q)).rejects.toThrow('timeout')
    await expect(getFootfall(q)).resolves.toEqual({ footfall: 3 })
    expect(post).toHaveBeenCalledTimes(2)
  })

  it('keeps different queries apart', async () => {
    const post = vi.spyOn(api, 'post').mockResolvedValue({ data: {} })
    await getFootfall(q)
    await getFootfall({ ...q, siteId: 's2' })
    expect(post).toHaveBeenCalledTimes(2)
  })
})
