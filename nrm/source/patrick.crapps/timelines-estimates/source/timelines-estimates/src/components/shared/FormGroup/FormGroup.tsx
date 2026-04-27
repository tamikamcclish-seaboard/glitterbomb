import { useId, useState, type ReactNode } from 'react';
import styles from './FormGroup.module.css';

interface FormGroupProps {
  label: string;
  htmlFor: string;
  tooltip?: string;
  required?: boolean;
  children: ReactNode;
}

export function FormGroup({
  label,
  htmlFor,
  tooltip,
  required,
  children,
}: FormGroupProps) {
  const tooltipId = useId();
  const [showTooltip, setShowTooltip] = useState(false);

  return (
    <div
      className={styles.group}
      {...(tooltip ? { 'aria-describedby': tooltipId } : {})}
    >
      <div className={styles.labelRow}>
        <label htmlFor={htmlFor} className={styles.label}>
          {label}
          {required && <span className={styles.required}> *</span>}
        </label>
        {tooltip && (
          <span className={styles.tooltipWrapper}>
            <button
              type="button"
              className={styles.tooltipTrigger}
              aria-label={`More info about ${label}`}
              onMouseEnter={() => setShowTooltip(true)}
              onMouseLeave={() => setShowTooltip(false)}
              onFocus={() => setShowTooltip(true)}
              onBlur={() => setShowTooltip(false)}
            >
              ⓘ
            </button>
            {showTooltip && (
              <span id={tooltipId} role="tooltip" className={styles.tooltip}>
                {tooltip}
              </span>
            )}
          </span>
        )}
      </div>
      {children}
    </div>
  );
}
