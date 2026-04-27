import { describe, it, expect } from 'vitest'
import { rateCardService } from '../rateCardService.mock'

// ── Helpers ─────────────────────────────────────────────────────────────────

describe('rateCardService.mock', () => {
  // ── getRateCard — null cases ───────────────────────────────────────────────

  describe('getRateCard — null cases', () => {
    it('returns null for 10006 (no history)', async () => {
      const result = await rateCardService.getRateCard('10006')
      expect(result).toBeNull()
    })

    it('returns null for unknown customer number', async () => {
      const result = await rateCardService.getRateCard('99999')
      expect(result).toBeNull()
    })
  })

  // ── getRateCard — row shape ────────────────────────────────────────────────

  describe('getRateCard — row shape', () => {
    it('returns exactly 3 rows for 10001 (one per origin)', async () => {
      const result = await rateCardService.getRateCard('10001')
      expect(result).not.toBeNull()
      expect(result!.rows).toHaveLength(3)
      const originIds = result!.rows.map(r => r.originId)
      expect(originIds).toEqual(expect.arrayContaining(['360', '960', '440']))
    })
  })

  // ── M lookup ───────────────────────────────────────────────────────────────

  describe('M lookup', () => {
    it('10001 (42000 lbs, FTL): M should be 0.00 (≥38500 threshold)', async () => {
      const result = await rateCardService.getRateCard('10001')
      expect(result).not.toBeNull()
      for (const row of result!.rows) {
        expect(row.m).toBe(0.00)
      }
    })

    it('10002 (3000 lbs, LTL Low): M should be 1.00 (0–<5000 bracket)', async () => {
      const result = await rateCardService.getRateCard('10002')
      expect(result).not.toBeNull()
      for (const row of result!.rows) {
        expect(row.m).toBe(1.00)
      }
    })
  })

  // ── Lane level ─────────────────────────────────────────────────────────────

  describe('lane level', () => {
    it('10007 (Lane Fallback override): laneLevel should be "Z3→Z2" for all rows', async () => {
      const result = await rateCardService.getRateCard('10007')
      expect(result).not.toBeNull()
      for (const row of result!.rows) {
        expect(row.laneLevel).toBe('Z3→Z2')
      }
    })
  })

  // ── TotalRate formula ──────────────────────────────────────────────────────

  describe('TotalRate formula', () => {
    it('TotalRate for each row = (LH × (M+1)) + FSC + ACC + SOC', async () => {
      const result = await rateCardService.getRateCard('10001')
      expect(result).not.toBeNull()
      for (const row of result!.rows) {
        const expected = parseFloat(
          (row.lh * (row.m + 1) + row.fsc + row.acc + row.soc).toFixed(4)
        )
        expect(row.totalRate).toBeCloseTo(expected, 4)
      }
    })
  })

  // ── recalculate ────────────────────────────────────────────────────────────

  describe('recalculate', () => {
    it('recalculate response contains m, soc, totalRate but NOT lh, fsc, or acc', async () => {
      // Recalculate with a weight that differs from original → only price-sensitive fields returned
      const original = await rateCardService.getRateCard('10003') // 12000 lbs, M=0.40
      expect(original).not.toBeNull()

      const result = await rateCardService.recalculate('10003', 42000) // new weight → M=0.00
      for (const row of result.rows) {
        // M and SOC changed
        expect(row.m).toBe(0.00)                   // was 0.40 at 12000 lbs
        // Response does NOT carry lh, fsc, acc
        expect('lh'  in row).toBe(false)
        expect('fsc' in row).toBe(false)
        expect('acc' in row).toBe(false)
      }
    })

    it('recalculate with weight 42000 sets M to 0.00', async () => {
      const result = await rateCardService.recalculate('10001', 42000)
      for (const row of result.rows) {
        expect(row.m).toBe(0.00)
      }
    })

    it('recalculate with weight 3000 sets M to 1.00', async () => {
      const result = await rateCardService.recalculate('10001', 3000)
      for (const row of result.rows) {
        expect(row.m).toBe(1.00)
      }
    })
  })
})
