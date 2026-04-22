import type { SOWRecord } from "../../types";
import { getCommandReadiness } from "./readiness";
import styles from "./ReadinessBanner.module.css";

type ReadinessBannerProps = {
  record: SOWRecord;
  compact?: boolean;
};

export function ReadinessBanner({ record, compact = false }: ReadinessBannerProps) {
  const readiness = getCommandReadiness(record);

  const statusConfig = {
    ready: {
      icon: "✓",
      label: "READY",
      cssClass: styles.ready,
    },
    followUp: {
      icon: "⚠",
      label: "FOLLOW-UP",
      cssClass: styles.followUp,
    },
    blocked: {
      icon: "✕",
      label: "BLOCKED",
      cssClass: styles.blocked,
    },
  };

  const config = statusConfig[readiness.status];

  if (compact) {
    // Compact pill format for drawer integration
    return (
      <div className={`${styles.banner} ${styles.compact} ${config.cssClass}`}>
        <div className={styles.header}>
          <span className={styles.icon}>{config.icon}</span>
          <span className={styles.label}>{config.label}</span>
        </div>
        <div className={styles.reasons}>
          {readiness.reasons.map((reason, idx) => (
            <div key={idx} className={styles.reason}>
              • {reason}
            </div>
          ))}
        </div>
        <div className={styles.nextAction}>
          <strong>NEXT:</strong> {readiness.nextAction}
        </div>
      </div>
    );
  }

  // Full banner format for command core or standalone
  return (
    <div className={`${styles.banner} ${styles.full} ${config.cssClass}`}>
      <div className={styles.header}>
        <div className={styles.titleRow}>
          <span className={styles.icon}>{config.icon}</span>
          <h3 className={styles.title}>COMMAND READINESS</h3>
        </div>
        <div className={styles.statusBadge}>{config.label}</div>
      </div>

      <div className={styles.content}>
        <div className={styles.reasons}>
          {readiness.reasons.map((reason, idx) => (
            <div key={idx} className={styles.reason}>
              • {reason}
            </div>
          ))}
        </div>
        <div className={styles.nextAction}>
          <strong>NEXT:</strong> {readiness.nextAction}
        </div>
      </div>
    </div>
  );
}
