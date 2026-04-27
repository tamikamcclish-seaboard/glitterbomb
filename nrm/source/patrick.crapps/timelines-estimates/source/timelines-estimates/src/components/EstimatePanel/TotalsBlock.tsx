import styles from './TotalsBlock.module.css';

interface TotalsBlockProps {
  subtotalHours: number;
  reworkHours: number;
  totalHours: number;
  calendarDays: number;
  startDate: string;
  endDate: string;
}

export function TotalsBlock({
  subtotalHours,
  reworkHours,
  totalHours,
  calendarDays,
  startDate,
  endDate,
}: TotalsBlockProps) {
  return (
    <div className={styles.block}>
      <div className={styles.row}>
        <span>Subtotal</span>
        <span>{subtotalHours.toFixed(1)}h</span>
      </div>
      <div className={styles.row}>
        <span>Rework Buffer</span>
        <span>{reworkHours.toFixed(1)}h</span>
      </div>
      <div className={styles.grandTotal}>
        <span>Grand Total</span>
        <span>{totalHours.toFixed(1)}h</span>
      </div>
      <div className={styles.calendarDays}>
        <span>Calendar Days</span>
        <span>{calendarDays}</span>
      </div>
      <div className={styles.dateRange}>
        Start: {startDate} → End: {endDate}
      </div>
    </div>
  );
}
