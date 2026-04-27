export interface ModelSettings {
  fscRatePerMile: number            // default 0.479
  marketAdjustmentFactor: number    // default 0.167
  fullTlWeightMinStandard: number   // default 38500
  fullTlWeightMinFpPlant: number    // default 41000
  minWeightForTlAggregation: number // default 30000
  stdDevLimitDefault: number        // default 2.5
  stdDevLimitCustomerHistory: number // default 1.0
  minimumLoadCount: number          // default 3
  laneDataWindowMonths: number      // default 3
  customerDataWindowMonths: number  // default 13
  customerHistoryIntervals: number[] // default [13, 26, 39, 52] (weeks)
}
