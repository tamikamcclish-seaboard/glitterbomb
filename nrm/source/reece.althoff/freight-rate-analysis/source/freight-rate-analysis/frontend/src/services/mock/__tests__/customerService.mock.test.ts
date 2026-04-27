import { describe, it, expect } from 'vitest'
import { customerService } from '../customerService.mock'

describe('customerService.mock', () => {
  // ── getCustomer ────────────────────────────────────────────────────────────

  describe('getCustomer', () => {
    it('returns Customer for known customer 10001', async () => {
      const result = await customerService.getCustomer('10001')
      expect(result).not.toBeNull()
      expect(result?.customerNumber).toBe('10001')
      expect(result?.name).toBe('Acme Pork Company')
    })

    it('returns null for unknown customer number', async () => {
      const result = await customerService.getCustomer('99999')
      expect(result).toBeNull()
    })
  })

  // ── getHistorySummary ──────────────────────────────────────────────────────

  describe('getHistorySummary', () => {
    it('returns null for 10006 (no history)', async () => {
      const result = await customerService.getHistorySummary('10006')
      expect(result).toBeNull()
    })

    it('returns non-null summary for 10001', async () => {
      const result = await customerService.getHistorySummary('10001')
      expect(result).not.toBeNull()
      expect(result?.customerNumber).toBe('10001')
      expect(result?.loadCount).toBeGreaterThan(0)
    })

    it('returns non-null summary for 10009-P (LUM Parent)', async () => {
      const result = await customerService.getHistorySummary('10009-P')
      expect(result).not.toBeNull()
      expect(result?.customerNumber).toBe('10009-P')
    })
  })

  // ── getWeightHistory ───────────────────────────────────────────────────────

  describe('getWeightHistory', () => {
    it('returns empty array for 10006 (no history)', async () => {
      const result = await customerService.getWeightHistory('10006')
      expect(result).toEqual([])
    })

    it('returns exactly 4 windows for 10001', async () => {
      const result = await customerService.getWeightHistory('10001')
      expect(result).toHaveLength(4)
    })

    it('365-day window has the largest loadCount among all windows', async () => {
      const result = await customerService.getWeightHistory('10001')
      const window365 = result.find(w => w.windowDays === 365)
      expect(window365).toBeDefined()
      const maxLoadCount = Math.max(...result.map(w => w.loadCount))
      expect(window365!.loadCount).toBe(maxLoadCount)
    })
  })

  // ── getShipmentHistory ─────────────────────────────────────────────────────

  describe('getShipmentHistory', () => {
    it('returns empty array for 10006 (no history)', async () => {
      const result = await customerService.getShipmentHistory('10006')
      expect(result).toEqual([])
    })

    it('returns shipment records for 10005 (customer with accessorials)', async () => {
      const result = await customerService.getShipmentHistory('10005')
      expect(result.length).toBeGreaterThan(0)

      const first = result[0]
      expect(first.shipmentNumber).toMatch(/^SHP-10005-/)
      expect(first.origin).toBeDefined()
      expect(first.weight).toBeGreaterThan(0)
      expect(first.date).toMatch(/^\d{4}-\d{2}-\d{2}$/)
    })
  })
})
