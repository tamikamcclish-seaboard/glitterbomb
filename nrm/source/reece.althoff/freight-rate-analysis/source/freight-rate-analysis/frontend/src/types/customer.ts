export interface Customer {
  customerNumber: string
  name: string
  city: string
  state: string
  accountType: string
  parentCustomerNumber?: string
}

export interface CustomerHistorySummary {
  customerNumber: string
  avgLoadWeight: number       // lbs
  totalAccessorialCharges: number  // $
  dataWindowDays: number     // days of history used
  loadCount: number
}

export interface WeightHistoryWindow {
  windowDays: number         // 30, 90, 180, 365
  avgWeight: number          // lbs
  minWeight: number          // lbs
  maxWeight: number          // lbs
  loadCount: number
}

export interface ShipmentRecord {
  shipmentNumber: string
  date: string               // ISO date
  origin: string             // origin ID
  weight: number             // lbs
  rate: number               // $/CWT
}
