// Phase 2: replace with api/customerService.ts
import type { Customer, CustomerHistorySummary, WeightHistoryWindow, ShipmentRecord } from '../../types/customer'

export interface ICustomerService {
  getCustomer(customerNumber: string): Promise<Customer | null>
  getHistorySummary(customerNumber: string): Promise<CustomerHistorySummary | null>
  getWeightHistory(customerNumber: string): Promise<WeightHistoryWindow[]>
  getShipmentHistory(customerNumber: string): Promise<ShipmentRecord[]>
}

// ── Customer records ──────────────────────────────────────────────────────────
const CUSTOMERS: Record<string, Customer> = {
  '10001': { customerNumber: '10001', name: 'Acme Pork Company',       city: 'Wichita',       state: 'KS', accountType: 'Direct' },
  '10002': { customerNumber: '10002', name: 'Blue Ridge Distribution', city: 'Salina',        state: 'KS', accountType: 'Direct' },
  '10003': { customerNumber: '10003', name: 'Cranberry Foods LLC',     city: 'Hutchinson',    state: 'KS', accountType: 'Direct' },
  '10004': { customerNumber: '10004', name: 'Delta Fresh Inc.',        city: 'Liberal',       state: 'KS', accountType: 'Direct' },
  '10005': { customerNumber: '10005', name: 'Eagle Valley Meats',      city: 'Dodge City',    state: 'KS', accountType: 'Direct' },
  '10006': { customerNumber: '10006', name: 'Fairview Foods LLC',      city: 'Garden City',   state: 'KS', accountType: 'Direct' },
  '10007': { customerNumber: '10007', name: 'Greenfield Grocery Co.',  city: 'Ames',          state: 'IA', accountType: 'Direct' },
  '10008': { customerNumber: '10008', name: 'Harbor Distribution Inc.',city: 'Topeka',        state: 'KS', accountType: 'Direct' },
  '10009-P': { customerNumber: '10009-P', name: 'Island Foods Group', city: 'Overland Park', state: 'KS', accountType: 'National' },
}

// ── History summaries ────────────────────────────────────────────────────────
interface CustomerSpec {
  avgWeight: number
  loadCount: number
  totalAccessorialCharges: number
}

const SPECS: Record<string, CustomerSpec> = {
  '10001':   { avgWeight: 42000, loadCount: 45, totalAccessorialCharges: 0 },
  '10002':   { avgWeight: 3000,  loadCount: 12, totalAccessorialCharges: 0 },
  '10003':   { avgWeight: 12000, loadCount: 18, totalAccessorialCharges: 0 },
  '10004':   { avgWeight: 27000, loadCount: 22, totalAccessorialCharges: 0 },
  '10005':   { avgWeight: 38500, loadCount: 30, totalAccessorialCharges: 1240.00 },
  '10007':   { avgWeight: 35000, loadCount: 8,  totalAccessorialCharges: 0 },
  '10008':   { avgWeight: 32000, loadCount: 15, totalAccessorialCharges: 890.00 },
  '10009-P': { avgWeight: 29000, loadCount: 25, totalAccessorialCharges: 0 },
}

// ── Weight history windows ───────────────────────────────────────────────────
function buildWeightWindows(spec: CustomerSpec): WeightHistoryWindow[] {
  const { avgWeight, loadCount } = spec
  const windows = [30, 90, 180, 365] as const
  const scaleFactor = [0.95, 0.98, 1.00, 1.00] as const // slight recency bias
  const loadScales  = [loadCount / 12, loadCount / 4, loadCount / 2, loadCount] as const

  return windows.map((days, i) => {
    const avg = Math.round(avgWeight * scaleFactor[i])
    const variance = Math.round(avg * 0.08) // ±8%
    return {
      windowDays: days,
      avgWeight: avg,
      minWeight: Math.round(avg - variance),
      maxWeight: Math.round(avg + variance),
      loadCount: Math.max(1, Math.round(loadScales[i])),
    }
  })
}

// ── Shipment records ─────────────────────────────────────────────────────────
const ORIGINS = ['360', '960', '440'] as const

function buildShipments(customerNumber: string, spec: CustomerSpec): ShipmentRecord[] {
  const { avgWeight } = spec
  const count = 8
  const today = new Date()
  const records: ShipmentRecord[] = []

  for (let i = 0; i < count; i++) {
    const daysAgo = 10 + i * 12
    const date = new Date(today)
    date.setDate(date.getDate() - daysAgo)
    const weight = Math.round(avgWeight * (0.92 + Math.random() * 0.16))
    const origin = ORIGINS[i % ORIGINS.length]
    records.push({
      shipmentNumber: `SHP-${customerNumber}-${String(i + 1).padStart(3, '0')}`,
      date: date.toISOString().slice(0, 10),
      origin,
      weight,
      rate: parseFloat((10.50).toFixed(2)),
    })
  }
  return records
}

// ── Service implementation ───────────────────────────────────────────────────
export const customerService: ICustomerService = {
  async getCustomer(customerNumber: string): Promise<Customer | null> {
    return CUSTOMERS[customerNumber] ?? null
  },

  async getHistorySummary(customerNumber: string): Promise<CustomerHistorySummary | null> {
    if (customerNumber === '10006') return null
    const spec = SPECS[customerNumber]
    if (!spec) return null
    return {
      customerNumber,
      avgLoadWeight: spec.avgWeight,
      totalAccessorialCharges: spec.totalAccessorialCharges,
      dataWindowDays: 365,
      loadCount: spec.loadCount,
    }
  },

  async getWeightHistory(customerNumber: string): Promise<WeightHistoryWindow[]> {
    if (customerNumber === '10006') return []
    const spec = SPECS[customerNumber]
    if (!spec) return []
    return buildWeightWindows(spec)
  },

  async getShipmentHistory(customerNumber: string): Promise<ShipmentRecord[]> {
    if (customerNumber === '10006') return []
    const spec = SPECS[customerNumber]
    if (!spec) return []
    return buildShipments(customerNumber, spec)
  },
}
