export interface ApiError {
  message: string
  statusCode: number
}

export interface LumperCustomer {
  customerNumber: string
  customerName: string
  level: 'ShipTo' | 'Parent'
  addedBy: string
  addedAt: string            // ISO datetime
  childShipTos?: LumperCustomer[]  // populated for Parent entries
}

export interface AdminUser {
  userId: string
  displayName: string
  upn: string
}

export interface DieselPricePoint {
  period: string            // ISO date (weekly)
  value: number             // $/gallon
}

export interface TlRatePoint {
  period: string            // ISO date
  avgRate: number           // $/CWT
  avgDist: number           // miles
  avgRateMile?: number       // $/mile (avgRate * 400 cwt avg / avgDist)
}
