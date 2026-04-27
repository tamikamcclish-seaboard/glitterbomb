// Phase 2: replace with api/dieselPriceService.ts (GET /api/diesel-prices)
import type { DieselPricePoint } from '../../types/common'

export interface IDieselPriceService {
  getDieselPrices(): Promise<DieselPricePoint[]>
}

function generateDieselPrices(): DieselPricePoint[] {
  // 52 weeks of weekly national average diesel prices
  // Realistic range ~$3.35–$3.95/gal, general downward trend
  const prices: DieselPricePoint[] = []
  const today = new Date()
  for (let i = 51; i >= 0; i--) {
    const d = new Date(today)
    d.setDate(d.getDate() - i * 7)
    const base = 3.85 - (i < 26 ? (26 - i) * 0.008 : 0)
    const noise = Math.sin(i * 0.4) * 0.06 + Math.cos(i * 0.2) * 0.04
    prices.push({
      period: d.toISOString().split('T')[0],
      value: Math.round((base + noise) * 1000) / 1000,
    })
  }
  return prices
}

const _dieselData = generateDieselPrices()

export const dieselPriceService: IDieselPriceService = {
  async getDieselPrices(): Promise<DieselPricePoint[]> {
    return _dieselData
  },
}
