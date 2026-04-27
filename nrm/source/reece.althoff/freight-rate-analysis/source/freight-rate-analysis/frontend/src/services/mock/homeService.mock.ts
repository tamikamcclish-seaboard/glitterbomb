// Phase 2: replace with api/homeService.ts (GET /api/home/tl-rate-history)
import type { TlRatePoint } from '../../types/common'

export type OriginKey = '360' | '440' | '960' | 'All'

export interface IHomeService {
  getTlRateHistory(origin: OriginKey): Promise<TlRatePoint[]>
}

// Per-origin base values — matched to rateCard mock origins
const ORIGIN_CONFIGS: Record<Exclude<OriginKey, 'All'>, { baseRate: number; baseDist: number }> = {
  '360': { baseRate: 11.25, baseDist: 740 },  // Guymon, OK — longer hauls, higher rate
  '440': { baseRate: 9.35, baseDist: 580 },   // Sioux City, IA
  '960': { baseRate: 8.30, baseDist: 490 },   // Saint Joseph, MO — shorter hauls
}

function generateForOrigin(base: { baseRate: number; baseDist: number }): TlRatePoint[] {
  const days = 180
  const points: TlRatePoint[] = []
  let distVal = base.baseDist
  for (let i = days; i >= 0; i--) {
    const d = new Date()
    d.setDate(d.getDate() - i)
    const noise = (Math.sin(i * 0.03) * 0.15) + (Math.cos(i * 0.018) * 0.08)
    distVal += (Math.random() - 0.49) * 2.5
    distVal = Math.max(300, Math.min(900, distVal))
    points.push({
      period: d.toISOString().split('T')[0],
      avgRate: Math.round((base.baseRate + noise) * 100) / 100,
      avgDist: Math.round(distVal),
    })
  }
  return points
}

function generateAll(perOrigin: Record<Exclude<OriginKey, 'All'>, TlRatePoint[]>): TlRatePoint[] {
  const origins = ['360', '440', '960'] as const
  return perOrigin['360'].map((_, i) => {
    const avgRate = Math.round(
      (origins.reduce((sum, o) => sum + perOrigin[o][i].avgRate, 0) / origins.length) * 100
    ) / 100
    const avgDist = Math.round(
      origins.reduce((sum, o) => sum + perOrigin[o][i].avgDist, 0) / origins.length
    )
    return { period: perOrigin['360'][i].period, avgRate, avgDist }
  })
}

const _perOrigin: Record<Exclude<OriginKey, 'All'>, TlRatePoint[]> = {
  '360': generateForOrigin(ORIGIN_CONFIGS['360']),
  '440': generateForOrigin(ORIGIN_CONFIGS['440']),
  '960': generateForOrigin(ORIGIN_CONFIGS['960']),
}

const _cache: Record<OriginKey, TlRatePoint[]> = {
  '360': _perOrigin['360'],
  '440': _perOrigin['440'],
  '960': _perOrigin['960'],
  'All': generateAll(_perOrigin),
}

export const homeService: IHomeService = {
  async getTlRateHistory(origin: OriginKey): Promise<TlRatePoint[]> {
    return _cache[origin]
  },
}