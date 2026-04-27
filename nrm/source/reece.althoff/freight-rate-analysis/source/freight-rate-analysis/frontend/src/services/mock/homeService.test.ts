import { describe, it, expect } from 'vitest'
import { homeService } from './homeService.mock'

describe('homeService.mock — getTlRateHistory', () => {
  it('returns a non-empty array for origin All', async () => {
    const result = await homeService.getTlRateHistory('All')
    expect(result.length).toBeGreaterThan(0)
  })

  it('returns a non-empty array for origin 360', async () => {
    const result = await homeService.getTlRateHistory('360')
    expect(result.length).toBeGreaterThan(0)
  })

  it('each point has a period string and positive numeric avgRate', async () => {
    const result = await homeService.getTlRateHistory('All')
    for (const point of result) {
      expect(typeof point.period).toBe('string')
      expect(point.period.length).toBeGreaterThan(0)
      expect(typeof point.avgRate).toBe('number')
      expect(point.avgRate).toBeGreaterThan(0)
    }
  })

  it('avgRate values are in realistic $/CWT range (> 5 and < 20)', async () => {
    const result = await homeService.getTlRateHistory('All')
    for (const point of result) {
      expect(point.avgRate).toBeGreaterThan(5)
      expect(point.avgRate).toBeLessThan(20)
    }
  })
})