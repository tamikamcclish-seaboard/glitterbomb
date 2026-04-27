import { useId, type ReactNode } from 'react';
import styles from './Tooltip.module.css';

interface TooltipProps {
  text: string;
  children: ReactNode;
}

export function Tooltip({ text, children }: TooltipProps) {
  const tooltipId = useId();

  return (
    <span className={styles.wrapper} aria-describedby={tooltipId}>
      {children}
      <span id={tooltipId} role="tooltip" className={styles.tooltip}>
        {text}
      </span>
    </span>
  );
}
