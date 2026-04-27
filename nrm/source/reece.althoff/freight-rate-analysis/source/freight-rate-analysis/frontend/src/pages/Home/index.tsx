// Home Dashboard page (Journey 0)
import { useState, useEffect } from 'react'
import TlRateHistoryChart from '../../components/TlRateHistoryChart'
import DieselPriceTrendChart from '../../components/DieselPriceTrendChart'
import { homeService, dieselPriceService } from '../../services'
import type { TlRatePoint, DieselPricePoint } from '../../types/common'
import type { OriginKey } from '../../services/mock/homeService.mock'
import styles from './Home.module.css'

const ORIGINS: { key: OriginKey; label: string }[] = [
  { key: 'All',  label: 'All' },
  { key: '360',  label: '360 — Guymon, OK' },
  { key: '440',  label: '440 — Sioux City, IA' },
  { key: '960',  label: '960 — St. Joseph, MO' },
]

export default function Home() {
  const [activeOrigin, setActiveOrigin] = useState<OriginKey>('All')
  const [tlData, setTlData] = useState<TlRatePoint[]>([])
  const [dieselData, setDieselData] = useState<DieselPricePoint[]>([])
  const [tlLoading, setTlLoading] = useState(true)
  const [dieselLoading, setDieselLoading] = useState(true)

  useEffect(() => {
    setTlLoading(true)
    homeService.getTlRateHistory(activeOrigin).then(d => {
      setTlData(d)
      setTlLoading(false)
    })
  }, [activeOrigin])

  useEffect(() => {
    dieselPriceService.getDieselPrices().then(d => {
      setDieselData(d)
      setDieselLoading(false)
    })
  }, [])

  return (
    <main className={styles.page}>
      <div className={styles.leftColumn}>
          <div className={styles.card}>
            <div className={styles.cardHeader}>
              <h2 className={styles.cardTitle}>TL Rate History</h2>
              <div className={styles.pillGroup}>
                {ORIGINS.map(o => (
                  <button
                    key={o.key}
                    className={
                      activeOrigin === o.key
                        ? `${styles.pill} ${styles.active}`
                        : styles.pill
                    }
                    onClick={() => setActiveOrigin(o.key)}
                  >
                    {o.label}
                  </button>
                ))}
              </div>
            </div>
            {tlLoading ? (
              <div className={styles.loading}>Loading…</div>
            ) : (
              <TlRateHistoryChart data={tlData} origin={activeOrigin} />
            )}
          </div>

          <div className={styles.card}>
            {dieselLoading ? (
              <div className={styles.loading}>Loading…</div>
            ) : (
              <DieselPriceTrendChart data={dieselData} />
            )}
          </div>
      </div>
    </main>
  )
}