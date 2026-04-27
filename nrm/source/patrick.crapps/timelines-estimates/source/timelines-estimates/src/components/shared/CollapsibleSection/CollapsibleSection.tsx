import { useId, type ReactNode } from 'react';
import styles from './CollapsibleSection.module.css';

interface CollapsibleSectionProps {
  title: string;
  icon: string;
  isOpen: boolean;
  onToggle: () => void;
  children: ReactNode;
}

export function CollapsibleSection({
  title,
  icon,
  isOpen,
  onToggle,
  children,
}: CollapsibleSectionProps) {
  const id = useId();
  const headerId = `${id}-header`;
  const bodyId = `${id}-body`;

  return (
    <div className={styles.card}>
      <h2 className={styles.heading}>
        <button
          type="button"
          id={headerId}
          className={styles.header}
          aria-expanded={isOpen}
          aria-controls={bodyId}
          onClick={onToggle}
        >
          <span className={styles.icon} aria-hidden="true">
            {icon}
          </span>
          <span className={styles.title}>{title}</span>
          <span
            className={`${styles.chevron} ${isOpen ? styles.chevronOpen : ''}`}
            aria-hidden="true"
          >
            ▸
          </span>
        </button>
      </h2>
      <div
        id={bodyId}
        role="region"
        aria-labelledby={headerId}
        className={`${styles.body} ${isOpen ? styles.bodyOpen : ''}`}
      >
        <div className={styles.bodyContent}>{children}</div>
      </div>
    </div>
  );
}
