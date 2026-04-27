import type { EstimateResult } from '../../engine/types';
import { CategoryGroup } from './CategoryGroup';
import { TotalsBlock } from './TotalsBlock';
import styles from './EstimatePanel.module.css';

interface EstimatePanelProps {
  estimate: EstimateResult;
}

export function EstimatePanel({ estimate }: EstimatePanelProps) {
  return (
    <aside className={styles.panel}>
      <h2 className={styles.heading}>Estimate Summary</h2>
      <div className={styles.groups}>
        {estimate.groups.map((group) => (
          <CategoryGroup key={group.category} group={group} />
        ))}
      </div>
      <div aria-live="polite">
        <TotalsBlock
          subtotalHours={estimate.subtotalHours}
          reworkHours={estimate.reworkHours}
          totalHours={estimate.totalHours}
          calendarDays={estimate.calendarDays}
          startDate={estimate.startDate}
          endDate={estimate.endDate}
        />
      </div>
    </aside>
  );
}
