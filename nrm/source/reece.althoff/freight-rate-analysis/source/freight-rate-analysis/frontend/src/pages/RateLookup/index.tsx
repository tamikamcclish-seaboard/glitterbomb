// Rate Lookup page — Ad-Hoc Rate Lookup (Journey 1) [Task 41]
import { useState, useRef } from 'react'
import CustomerSummaryCard from '../../components/CustomerSummaryCard'
import WeightHistoryChart from '../../components/WeightHistoryChart'
import RateCardTable from '../../components/RateCardTable'
import { customerService, rateCardService } from '../../services'
import type {
  Customer,
  CustomerHistorySummary,
  WeightHistoryWindow,
  ShipmentRecord,
} from '../../types/customer'
import type { RateCard } from '../../types/rateCard'
import styles from './RateLookup.module.css'

type Tab = 'weight' | 'shipment'

export default function RateLookup() {
  const [inputValue, setInputValue] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [customer, setCustomer] = useState<Customer | null>(null)
  const [historySummary, setHistorySummary] = useState<CustomerHistorySummary | null>(null)
  const [weightHistory, setWeightHistory] = useState<WeightHistoryWindow[]>([])
  const [rateCard, setRateCard] = useState<RateCard | null>(null)
  const [shipmentHistory, setShipmentHistory] = useState<ShipmentRecord[]>([])
  const [isRecalculating, setIsRecalculating] = useState(false)
  const [overrideWeight, setOverrideWeight] = useState<number | undefined>(undefined)
  const [activeTab, setActiveTab] = useState<Tab>('weight')
  const [additionalInfoOpen, setAdditionalInfoOpen] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  const hasResults = customer !== null
  const hasHistory = weightHistory.length > 0

  async function handleLookup() {
    const trimmed = inputValue.trim()
    if (!trimmed) return

    setLoading(true)
    setError(null)
    setCustomer(null)
    setHistorySummary(null)
    setWeightHistory([])
    setRateCard(null)
    setShipmentHistory([])
    setOverrideWeight(undefined)

    try {
      const [cust, summary, windows] = await Promise.all([
        customerService.getCustomer(trimmed),
        customerService.getHistorySummary(trimmed),
        customerService.getWeightHistory(trimmed),
      ])

      if (!cust) {
        setError(`Customer not found: ${trimmed}`)
        setLoading(false)
        return
      }

      setCustomer(cust)
      setHistorySummary(summary)
      setWeightHistory(windows)

      // Fetch rate card + shipment history in parallel once customer is confirmed
      const [card, shipments] = await Promise.all([
        rateCardService.getRateCard(trimmed),
        customerService.getShipmentHistory(trimmed),
      ])

      setRateCard(card)
      setShipmentHistory(shipments)
    } catch {
      setError('An error occurred while fetching data. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  async function handleRecalculate(weight: number) {
    if (!customer) return
    setIsRecalculating(true)
    setOverrideWeight(weight)
    try {
      const response = await rateCardService.recalculate(customer.customerNumber, weight)
      setRateCard(prev => {
        if (!prev) return prev
        const updatedRows = prev.rows.map(row => {
          const updated = response.rows.find(r => r.originId === row.originId)
          if (!updated) return row
          return { ...row, m: updated.m, soc: updated.soc, totalRate: updated.totalRate }
        })
        return { ...prev, rows: updatedRows }
      })
    } finally {
      setIsRecalculating(false)
    }
  }

  function handleReset() {
    setInputValue('')
    setError(null)
    setCustomer(null)
    setHistorySummary(null)
    setWeightHistory([])
    setRateCard(null)
    setShipmentHistory([])
    setOverrideWeight(undefined)
    setActiveTab('weight')
    setAdditionalInfoOpen(false)
    setTimeout(() => inputRef.current?.focus(), 0)
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Enter') handleLookup()
  }

  const avgWeightLbs = historySummary?.avgLoadWeight ?? 0
  const totalLoadCount = historySummary?.loadCount ?? 0
  const totalAccessorialCharges = historySummary?.totalAccessorialCharges ?? 0

  return (
    <main className={styles.page}>
      <h1 className={styles.pageTitle}>Ad-Hoc Rate Lookup</h1>

      {!hasResults && !loading && (
        <p className={styles.subtext}>
          Enter a customer number to view weight history and rate card.
        </p>
      )}

      <div className={`${styles.searchRow} ${hasResults ? styles.searchRowCompact : ''}`}>
        <input
          ref={inputRef}
          type="text"
          className={styles.searchInput}
          placeholder="Customer Number (e.g. 10001)"
          value={inputValue}
          onChange={e => setInputValue(e.target.value)}
          onKeyDown={handleKeyDown}
          aria-label="Customer number"
          disabled={loading}
        />
        <button
          type="button"
          className={styles.lookupBtn}
          onClick={handleLookup}
          disabled={loading || !inputValue.trim()}
        >
          Look Up
        </button>
      </div>

      {error && (
        <p className={styles.errorMsg} role="alert">{error}</p>
      )}

      {loading && (
        <div className={styles.spinnerWrap} role="status" aria-label="Loading">
          <div className={styles.spinner} />
        </div>
      )}

      {hasResults && !loading && (
        <>
          <CustomerSummaryCard
            customerNumber={customer.customerNumber}
            customerName={customer.name}
            avgWeightLbs={avgWeightLbs}
            totalLoadCount={totalLoadCount}
            totalAccessorialCharges={totalAccessorialCharges}
            onLookupAnother={handleReset}
          />

          {!hasHistory && (
            <div className={styles.noHistoryCard}>
              <p>No shipment history found for this customer. No rate card available.</p>
              <button type="button" className={styles.lookupAnotherLink} onClick={handleReset}>
                Look Up Another
              </button>
            </div>
          )}

          {hasHistory && (
            <>
              <div className={styles.midRow}>
                <div className={styles.chartCol}>
                  <WeightHistoryChart windows={weightHistory} />
                </div>
                <div className={styles.detailCol}>
                  <div className={styles.tabBar}>
                    <button
                      type="button"
                      className={`${styles.tabBtn} ${activeTab === 'weight' ? styles.tabActive : ''}`}
                      onClick={() => setActiveTab('weight')}
                    >
                      Weight History
                    </button>
                    <button
                      type="button"
                      className={`${styles.tabBtn} ${activeTab === 'shipment' ? styles.tabActive : ''}`}
                      onClick={() => setActiveTab('shipment')}
                    >
                      Shipment Records
                    </button>
                  </div>

                  {activeTab === 'weight' && (
                    <div className={styles.tabContent}>
                      <table className={styles.detailTable} aria-label="Weight history by period">
                        <thead>
                          <tr>
                            <th scope="col">Period</th>
                            <th scope="col">Avg Weight</th>
                            <th scope="col">Min Weight</th>
                            <th scope="col">Max Weight</th>
                            <th scope="col">Load Count</th>
                          </tr>
                        </thead>
                        <tbody>
                          {weightHistory.map(w => (
                            <tr key={w.windowDays}>
                              <td>{w.windowDays}d</td>
                              <td>{w.avgWeight.toLocaleString()}</td>
                              <td>{w.minWeight.toLocaleString()}</td>
                              <td>{w.maxWeight.toLocaleString()}</td>
                              <td>{w.loadCount}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}

                  {activeTab === 'shipment' && (
                    <div className={styles.tabContent}>
                      {shipmentHistory.length === 0 ? (
                        <p className={styles.noRecords}>No records available.</p>
                      ) : (
                        <table className={styles.detailTable} aria-label="Shipment records">
                          <thead>
                            <tr>
                              <th scope="col">Shipment #</th>
                              <th scope="col">Date</th>
                              <th scope="col">Origin</th>
                              <th scope="col">Weight</th>
                              <th scope="col">Rate/CWT</th>
                            </tr>
                          </thead>
                          <tbody>
                            {shipmentHistory.slice(-10).map(s => (
                              <tr key={s.shipmentNumber}>
                                <td>{s.shipmentNumber}</td>
                                <td>{s.date}</td>
                                <td>{s.origin}</td>
                                <td>{s.weight.toLocaleString()}</td>
                                <td>${s.rate.toFixed(2)}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {rateCard && (
                <div className={styles.rateCardWrap}>
                  <RateCardTable
                    rateCard={rateCard}
                    onRecalculate={handleRecalculate}
                    isRecalculating={isRecalculating}
                    overrideWeight={overrideWeight}
                  />
                  <div className={styles.additionalInfoWrap}>
                    <div className={styles.additionalInfoDivider} />
                    <button
                      type="button"
                      className={styles.additionalInfoToggle}
                      onClick={() => setAdditionalInfoOpen(o => !o)}
                      aria-expanded={additionalInfoOpen}
                    >
                      <span className={styles.additionalInfoChevron}>{additionalInfoOpen ? '▲' : '▼'}</span>
                      Additional Info
                    </button>
                    {additionalInfoOpen && (
                      <div className={styles.additionalInfoPanel}>
                        <div className={styles.varianceTitle}>Cost Variance Summary</div>
                        <p className={styles.varianceSubtext}>
                          Compares allocated vs. absorbed freight by origin, showing rate deltas and estimated variance impact.
                        </p>
                        <div className={styles.varianceTableWrap}>
                          <table className={styles.varianceTable} aria-label="Cost variance summary by origin">
                            <thead>
                              <tr>
                                <th>Origin</th>
                                <th>Order Count</th>
                                <th>Weight Billed</th>
                                <th>Alloc Freight</th>
                                <th>Absorbed Freight</th>
                                <th>Variance</th>
                                <th>Variance %</th>
                                <th>Current Rate</th>
                                <th>New Rate</th>
                                <th>Est New Variance</th>
                                <th>Est New Var %</th>
                                <th>Breakeven Rate</th>
                              </tr>
                            </thead>
                            <tbody>
                              {rateCard.rows.map(row => {
                                const orderCount     = Math.round((totalLoadCount ?? 0) / 3)
                                const weightBilled   = Math.round((avgWeightLbs ?? 0) * (totalLoadCount ?? 0) / 3)
                                // Absorbed freight = what we pay the carrier (linehaul + fuel only, no markup)
                                const absorbedFreight  = (row.lh + row.fsc) * weightBilled / 100
                                // Alloc freight = what we currently invoice the customer (at their contract rate)
                                const allocFreight     = row.priorRate * weightBilled / 100
                                const variance         = allocFreight - absorbedFreight          // positive = we're making money
                                const variancePct      = absorbedFreight > 0 ? (variance / absorbedFreight * 100) : 0
                                // Estimated impact at the new model rate
                                const newAllocFreight  = row.totalRate * weightBilled / 100
                                const estNewVariance   = newAllocFreight - absorbedFreight
                                const estNewVariancePct = absorbedFreight > 0 ? (estNewVariance / absorbedFreight * 100) : 0
                                // Breakeven = rate at which alloc exactly covers carrier cost
                                const breakevenRate    = weightBilled > 0 ? (absorbedFreight * 100 / weightBilled) : 0
                                return (
                                  <tr key={row.originId}>
                                    <td>{row.originLabel}</td>
                                    <td>{orderCount.toLocaleString()}</td>
                                    <td>{weightBilled.toLocaleString()} lbs</td>
                                    <td>${allocFreight.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                                    <td>${absorbedFreight.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                                    <td className={variance < 0 ? styles.varNeg : styles.varPos}>${variance < 0 ? '-' : ''}${Math.abs(variance).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                                    <td className={variancePct < 0 ? styles.varNeg : styles.varPos}>{variancePct.toFixed(1)}%</td>
                                    <td>${row.priorRate.toFixed(2)}</td>
                                    <td>${row.totalRate.toFixed(2)}</td>
                                    <td className={estNewVariance < 0 ? styles.varNeg : styles.varPos}>${estNewVariance.toFixed(2)}</td>
                                    <td className={estNewVariancePct < 0 ? styles.varNeg : styles.varPos}>{estNewVariancePct.toFixed(1)}%</td>
                                    <td>${breakevenRate.toFixed(2)}</td>
                                  </tr>
                                )
                              })}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </>
          )}
        </>
      )}
    </main>
  )
}
