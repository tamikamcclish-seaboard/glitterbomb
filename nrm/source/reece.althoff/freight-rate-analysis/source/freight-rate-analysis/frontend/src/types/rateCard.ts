export interface RateCardRow {
  originId: string           // 360, 960, 440
  originLabel: string        // e.g. "Guymon, OK"
  lh: number                 // $/CWT
  fsc: number                // $/CWT
  acc: number                // $/CWT
  soc: number                // $/CWT
  m: number                  // multiplier (0.00–1.00)
  totalRate: number          // $/CWT
  priorRate: number          // $/CWT — customer's existing contract rate
  laneLevel: string          // Z3→Z3, Z3→Z2, Z3→State, Z3→Region
}

export interface RateCard {
  customerNumber: string
  latestAvgWeight: number    // lbs — used for M/SOC lookup
  rows: RateCardRow[]
}

export interface RecalculateRequest {
  customerNumber: string
  overrideWeight: number     // lbs
}

export interface RecalculateResponse {
  rows: Pick<RateCardRow, 'originId' | 'm' | 'soc' | 'totalRate'>[]
}
