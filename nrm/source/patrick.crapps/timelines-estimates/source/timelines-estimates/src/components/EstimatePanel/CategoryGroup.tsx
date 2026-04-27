import type { EstimateCategoryGroup } from '../../engine/types';
import styles from './CategoryGroup.module.css';

interface CategoryGroupProps {
  group: EstimateCategoryGroup;
}

export function CategoryGroup({ group }: CategoryGroupProps) {
  if (group.subtotal === 0) {
    return null;
  }

  return (
    <div className={styles.group}>
      <h3 className={styles.heading}>{group.category}</h3>
      <ul className={styles.items}>
        {group.items.map((item) => (
          <li key={item.subItem} className={styles.item}>
            <span className={styles.label}>{item.subItem}</span>
            <span className={styles.hours}>{item.adjustedHours.toFixed(1)}h</span>
          </li>
        ))}
      </ul>
      <div className={styles.subtotal}>
        <span>Subtotal</span>
        <span>{group.subtotal.toFixed(1)}h</span>
      </div>
    </div>
  );
}
