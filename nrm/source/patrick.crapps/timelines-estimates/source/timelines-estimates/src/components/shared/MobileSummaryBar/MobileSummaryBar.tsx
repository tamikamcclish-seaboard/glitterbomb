import styles from './MobileSummaryBar.module.css';

interface MobileSummaryBarProps {
  totalHours: number;
  calendarDays: number;
}

export function MobileSummaryBar({
  totalHours,
  calendarDays,
}: MobileSummaryBarProps) {
  return (
    <div className={styles.bar}>
      <span>Total: {totalHours}h</span>
      <span className={styles.divider}>|</span>
      <span>Timeline: {calendarDays} days</span>
    </div>
  );
}
