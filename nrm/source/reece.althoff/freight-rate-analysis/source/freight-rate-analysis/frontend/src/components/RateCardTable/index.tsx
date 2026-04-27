// RateCardTable — freight rate card with what-if override [Task 39]
import { useState, useEffect } from 'react'
import type { RateCard } from '../../types/rateCard'
import styles from './RateCardTable.module.css'

interface RateCardTableProps {
  rateCard: RateCard
  onRecalculate: (overrideWeight: number) => void
  isRecalculating?: boolean
  overrideWeight?: number
}

const LANE_BADGE_CLASSES: Record<string, string> = {
  'Z3→Z3':     'badgeGreen',
  'Z3→Z2':     'badgeYellow',
  'Z3→State':  'badgeOrange',
  'Z3→Region': 'badgeRed',
  'No Lane':   'badgeGray',
}

function LaneBadge({ level }: { level: string }) {
  const extraClass = styles[LANE_BADGE_CLASSES[level] ?? 'badgeGray']
  return <span className={`${styles.badge} ${extraClass}`}>{level}</span>
}

export default function RateCardTable({
  rateCard,
  onRecalculate,
  isRecalculating = false,
  overrideWeight,
}: RateCardTableProps) {
  const [inputWeight, setInputWeight] = useState<number>(rateCard.latestAvgWeight)

  // Reset input when a new rate card is loaded
  useEffect(() => {
    setInputWeight(rateCard.latestAvgWeight)
  }, [rateCard.customerNumber, rateCard.latestAvgWeight])

  const hasOverride =
    overrideWeight !== undefined && overrideWeight !== rateCard.latestAvgWeight

  return (
    <div className={styles.wrapper}>
      {/* Rate table */}
      <div className={styles.tableWrap}>
        <table className={styles.table} aria-label="Freight rate card by origin">
          <thead>
            <tr>
              <th scope="col">Origin</th>
              <th scope="col">LH ($/CWT)</th>
              <th scope="col">FSC ($/CWT)</th>
              <th scope="col">ACC ($/CWT)</th>
              <th scope="col">SOC ($/CWT)</th>
              <th scope="col">M Factor</th>
              <th scope="col" className={styles.totalRateHeader}>Total Rate ($/CWT)</th>
              <th scope="col">Lane Level</th>
            </tr>
          </thead>
          <tbody>
            {rateCard.rows.map((row, idx) => (
              <tr key={row.originId} className={idx % 2 === 0 ? styles.rowEven : styles.rowOdd}>
                <td>
                  <div className={styles.originId}>{row.originId}</div>
                  <div className={styles.originLabel}>{row.originLabel}</div>
                </td>
                <td>{row.lh.toFixed(4)}</td>
                <td>{row.fsc.toFixed(4)}</td>
                <td>{row.acc.toFixed(4)}</td>
                <td>{row.soc.toFixed(4)}</td>
                <td>{row.m.toFixed(2)}</td>
                <td className={styles.totalRateCell}>
                  <strong>{row.totalRate.toFixed(4)}</strong>
                </td>
                <td>
                  <LaneBadge level={row.laneLevel} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p className={styles.formula}>
        Total Rate ($/CWT) = (LH × (M + 1)) + FSC + ACC + SOC &nbsp;|&nbsp; All values in $/CWT
      </p>

      {/* What-If Override */}
      <div className={styles.override}>
        <label htmlFor="override-weight-input" className={styles.overrideLabel}>
          Override Avg Weight:
        </label>
        <input
          id="override-weight-input"
          type="number"
          className={styles.overrideInput}
          value={inputWeight}
          min={1}
          max={99999}
          step={100}
          onChange={e => setInputWeight(Number(e.target.value))}
          disabled={isRecalculating}
          aria-label="Override average weight in lbs"
        />
        <span className={styles.unit}>lbs</span>
        <button
          type="button"
          className={styles.recalcBtn}
          onClick={() => onRecalculate(inputWeight)}
          disabled={isRecalculating}
        >
          {isRecalculating ? 'Recalculating…' : 'Recalculate'}
        </button>
        {hasOverride && (
          <span className={styles.overrideNote} aria-live="polite">
            Showing recalculated rate for {overrideWeight!.toLocaleString()} lbs override
          </span>
        )}
      </div>
    </div>
  )
}

