export interface ModelSettings {
  // Lane Data Window
  laneDataWindowMonths: number        // default: 12, min: 1, max: 60
  minimumLoadCount: number            // default: 3, min: 1, max: 20
  minWeightLbs: number                // default: 10000
  stdDevLimitLaneHistory: number      // default: 2.0
  // Market Adjustment
  marketAdjustmentFactor: number      // default: 0.00, min: -0.50, max: 0.50 (shown as %)
  // Customer History
  customerDataWindowMonths: number    // default: 24
  stdDevLimitCustomerHistory: number  // default: 2.0
  // TL Rate Model
  fullTlWeightMinLbs: number          // default: 45000
  // EIA Diesel
  dieselSurchargeRpmThreshold: number // default: 3.20 ($/gal)
  fscRatePerMile: number              // default: 0.10 ($/mile)
  // Schedule
  autoRunEnabled: boolean             // default: false
  scheduleExpression: string          // default: "0 2 * * 1" (cron)
}

export interface ModelRunRecord {
  runId: string
  runDate: string             // ISO datetime
  triggeredBy: string         // "Manual" | "Scheduled"
  status: 'Complete' | 'Running' | 'Queued' | 'Failed'
  durationSeconds: number     // 0 if Running/Queued
  customerCount: number       // total customers in run
  downloadToken?: string      // available when status=Complete
}

export type ModelRunStatus = ModelRunRecord['status']

export interface AppUser {
  userId: string
  displayName: string
  email: string
  isAdmin: boolean
}

export interface LumperCustomer {
  customerNumber: string
  customerName: string
  level: 'ShipTo' | 'Parent'
  parentCustomerNumber?: string    // set when level=ShipTo and parent is on list
  childShipTos?: LumperCustomer[]  // set when level=Parent, contains its ship-tos
}

export interface ScheduleConfig {
  autoRunEnabled: boolean
  scheduleExpression: string
}
