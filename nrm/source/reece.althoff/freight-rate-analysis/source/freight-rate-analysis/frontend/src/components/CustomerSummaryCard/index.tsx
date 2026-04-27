// CustomerSummaryCard — horizontal customer info strip [Task 37]
import styles from './CustomerSummaryCard.module.css'

interface CustomerSummaryCardProps {
  customerNumber: string
  customerName: string
  avgWeightLbs: number
  totalLoadCount: number
  totalAccessorialCharges: number
  onLookupAnother?: () => void
}

export default function CustomerSummaryCard({
  customerNumber,
  customerName,
  avgWeightLbs,
  totalLoadCount,
  totalAccessorialCharges,
  onLookupAnother,
}: CustomerSummaryCardProps) {
  const hasNoHistory = avgWeightLbs === 0 && totalLoadCount === 0

  return (
    <div className={styles.card} role="region" aria-label="Customer summary">
      {/* Identity — icon + name + number */}
      <div className={styles.identity}>
        <span className={styles.icon} aria-hidden="true">🏢</span>
        <div className={styles.nameBlock}>
          <span className={styles.name}>{customerName}</span>
          <span className={styles.number}>#{customerNumber}</span>
        </div>
      </div>

      {/* Stats or no-history banner */}
      {hasNoHistory ? (
        <div className={styles.noHistory} role="alert">
          No shipment history found
        </div>
      ) : (
        <div className={styles.stats}>
          <div className={styles.statChip}>
            <span className={styles.statLabel}>Avg Weight</span>
            <span className={styles.statValue}>{avgWeightLbs.toLocaleString()} lbs</span>
          </div>
          <div className={styles.statChip}>
            <span className={styles.statLabel}>Load Count</span>
            <span className={styles.statValue}>{totalLoadCount.toLocaleString()}</span>
          </div>
          <div className={styles.statChip}>
            <span className={styles.statLabel}>Acc Charges</span>
            <span className={styles.statValue}>
              $
              {totalAccessorialCharges.toLocaleString('en-US', {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}
            </span>
          </div>
        </div>
      )}

      {/* Look Up Another button */}
      {onLookupAnother && (
        <div className={styles.actions}>
          <button type="button" className={styles.lookupBtn} onClick={onLookupAnother}>
            Look Up Another
          </button>
        </div>
      )}
    </div>
  )
}

