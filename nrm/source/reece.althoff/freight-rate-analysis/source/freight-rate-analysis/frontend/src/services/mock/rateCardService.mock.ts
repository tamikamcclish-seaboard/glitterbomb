// Phase 2: replace with api/rateCardService.ts
import type { RateCard, RateCardRow, RecalculateResponse } from '../../types/rateCard'

export interface IRateCardService {
  getRateCard(customerNumber: string): Promise<RateCard | null>
  recalculate(customerNumber: string, overrideWeight: number): Promise<RecalculateResponse>
}

// ── M lookup table (SPEC F18) — $/lb internal ────────────────────────────────
function getM(avgWeightLbs: number): number {
  if (avgWeightLbs < 5000)  return 1.00
  if (avgWeightLbs < 7500)  return 0.80
  if (avgWeightLbs < 10000) return 0.60
  if (avgWeightLbs < 15000) return 0.40
  if (avgWeightLbs < 20000) return 0.30
  if (avgWeightLbs < 25000) return 0.25
  if (avgWeightLbs < 30000) return 0.15
  if (avgWeightLbs < 35000) return 0.10
  if (avgWeightLbs < 38500) return 0.05
  return 0.00
}

// ── SOC flat fee lookup (SPEC F23) ───────────────────────────────────────────
function getSocFlatFee(avgWeightLbs: number): number {
  if (avgWeightLbs < 5000)  return 88.50
  if (avgWeightLbs < 7500)  return 95.50
  if (avgWeightLbs < 10000) return 90.25
  if (avgWeightLbs < 15000) return 86.75
  if (avgWeightLbs < 20000) return 68.00
  if (avgWeightLbs < 25000) return 51.00
  if (avgWeightLbs < 30000) return 42.50
  if (avgWeightLbs < 35000) return 25.50
  if (avgWeightLbs < 38500) return 8.50
  return 0.00
}

// SOC in $/CWT = flatFee / weight * 100
function getSocCwt(avgWeightLbs: number): number {
  if (avgWeightLbs <= 0) return 0
  return (getSocFlatFee(avgWeightLbs) / avgWeightLbs) * 100
}

// ── Total Rate (SPEC F10): (LH × (M + 1)) + FSC + ACC + SOC — all $/CWT ────
function getTotalRate(lh: number, fsc: number, acc: number, soc: number, m: number): number {
  return lh * (m + 1) + fsc + acc + soc
}

// ── Per-origin mock values ($/CWT) ───────────────────────────────────────────
interface OriginConfig {
  originId: string
  originLabel: string
  lh: number    // $/CWT
  fsc: number   // $/CWT
}

const ORIGINS: OriginConfig[] = [
  { originId: '360', originLabel: 'Guymon, OK',       lh: 9.80, fsc: 1.45 },
  { originId: '960', originLabel: 'Saint Joseph, MO', lh: 7.20, fsc: 1.05 },
  { originId: '440', originLabel: 'Sioux City, IA',   lh: 8.10, fsc: 1.22 },
]

// ── ACC overrides ($/CWT) ────────────────────────────────────────────────────
const ACC_OVERRIDES: Record<string, number> = {
  '10005': 0.62,
  '10008': 0.48,
}

// ── Lane level overrides ─────────────────────────────────────────────────────
const LANE_LEVEL_OVERRIDE: Record<string, string> = {
  '10007': 'Z3→Z2',
}

// ── Prior-rate factors (contract rate relative to model rate) ────────────────
// Values < 1.0 → customer is undercharged vs model (unfavorable variance)
// Values > 1.0 → customer is overcharged vs model (favorable variance)
const PRIOR_RATE_FACTOR: Record<string, number> = {
  '10001': 0.94,    // stale contract — undercharging
  '10002': 1.08,    // overcharging on small shipments
  '10003': 0.89,    // significantly undercharging
  '10004': 1.03,    // slight overcharge
  '10005': 0.97,    // slight undercharge
  '10007': 1.00,    // exactly on market
  '10008': 0.92,    // undercharging
  '10009-P': 1.06,  // overcharging on parent account
}

// ── Average weights per customer ─────────────────────────────────────────────
const AVG_WEIGHT: Record<string, number> = {
  '10001':   42000,
  '10002':   3000,
  '10003':   12000,
  '10004':   27000,
  '10005':   38500,
  '10007':   35000,
  '10008':   32000,
  '10009-P': 29000,
}

function buildRows(customerNumber: string, avgWeight: number): RateCardRow[] {
  const m   = getM(avgWeight)
  const soc = getSocCwt(avgWeight)
  const acc = ACC_OVERRIDES[customerNumber] ?? 0
  const laneLevel = LANE_LEVEL_OVERRIDE[customerNumber] ?? 'Z3→Z3'
  const factor = PRIOR_RATE_FACTOR[customerNumber] ?? 1.0

  return ORIGINS.map(o => {
    const newRate = getTotalRate(o.lh, o.fsc, acc, soc, m)
    return {
      originId:    o.originId,
      originLabel: o.originLabel,
      lh:          o.lh,
      fsc:         o.fsc,
      acc,
      soc,
      m,
      totalRate: parseFloat(newRate.toFixed(4)),
      priorRate: parseFloat((newRate * factor).toFixed(4)),
      laneLevel,
    }
  })
}

export const rateCardService: IRateCardService = {
  async getRateCard(customerNumber: string): Promise<RateCard | null> {
    // 10006 has no history — no rate card
    if (customerNumber === '10006') return null
    const avgWeight = AVG_WEIGHT[customerNumber]
    if (avgWeight === undefined) return null
    return {
      customerNumber,
      latestAvgWeight: avgWeight,
      rows: buildRows(customerNumber, avgWeight),
    }
  },

  async recalculate(customerNumber: string, overrideWeight: number): Promise<RecalculateResponse> {
    const acc = ACC_OVERRIDES[customerNumber] ?? 0
    const m   = getM(overrideWeight)
    const soc = getSocCwt(overrideWeight)

    const rows = ORIGINS.map(o => ({
      originId:  o.originId,
      m,
      soc,
      totalRate: parseFloat(getTotalRate(o.lh, o.fsc, acc, soc, m).toFixed(4)),
    }))

    return { rows }
  },
}
