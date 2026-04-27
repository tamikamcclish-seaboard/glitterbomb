import { describe, it, expect } from 'vitest'
import { dieselPriceService } from './dieselPriceService.mock'

describe('dieselPriceService.mock — getDieselPrices', () => {
  it('returns exactly 52 data points', async () => {
    const result = await dieselPriceService.getDieselPrices()
    expect(result).toHaveLength(52)
  })

  it('each point has a period string and numeric value', async () => {
    const result = await dieselPriceService.getDieselPrices()
    for (const point of result) {
      expect(typeof point.period).toBe('string')
      expect(point.period.length).toBeGreaterThan(0)
      expect(typeof point.value).toBe('number')
    }
  })

  it('value is in realistic $/gal range (> 2.00 and < 6.00)', async () => {
    const result = await dieselPriceService.getDieselPrices()
    for (const point of result) {
      expect(point.value).toBeGreaterThan(2.0)
      expect(point.value).toBeLessThan(6.0)
    }
  })

  it('points are in chronological order (last period > first period)', async () => {
    const result = await dieselPriceService.getDieselPrices()
    const first = result[0].period
    const last = result[result.length - 1].period
    expect(last > first).toBe(true)
  })
})
