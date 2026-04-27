import type { Assumptions } from '../../../engine/types';
import { CollapsibleSection } from '../../shared/CollapsibleSection/CollapsibleSection';
import { FormGroup } from '../../shared/FormGroup/FormGroup';
import styles from './AssumptionsSection.module.css';

interface AssumptionsSectionProps {
  assumptions: Assumptions;
  onAssumptionsChange: (field: keyof Assumptions, value: number) => void;
  isOpen: boolean;
  onToggle: () => void;
}

export function AssumptionsSection({
  assumptions,
  onAssumptionsChange,
  isOpen,
  onToggle,
}: AssumptionsSectionProps) {
  return (
    <CollapsibleSection title="Assumptions" icon="⚙️" isOpen={isOpen} onToggle={onToggle}>
      <div className={styles.fields}>
        <FormGroup
          label="Hours per Day"
          htmlFor="hoursPerDay"
          tooltip="Productive coding hours per work day (not total office hours)"
        >
          <input
            type="number"
            id="hoursPerDay"
            className={styles.numberInput}
            min={1}
            max={12}
            step={1}
            value={assumptions.hoursPerDay}
            onChange={(e) =>
              onAssumptionsChange('hoursPerDay', Number(e.target.value))
            }
          />
        </FormGroup>

        <FormGroup
          label="AI Acceleration Factor"
          htmlFor="aiFactor"
          tooltip="Percentage of effort reduced by AI-assisted development. Higher = more AI acceleration."
        >
          <div className={styles.rangeWrapper}>
            <input
              type="range"
              id="aiFactor"
              className={styles.rangeInput}
              min={0}
              max={1}
              step={0.05}
              value={assumptions.aiFactor}
              onChange={(e) =>
                onAssumptionsChange('aiFactor', Number(e.target.value))
              }
            />
            <span className={styles.rangeLabel}>
              {Math.round(assumptions.aiFactor * 100)}%
            </span>
          </div>
        </FormGroup>

        <FormGroup
          label="Rework Buffer"
          htmlFor="reworkBuffer"
          tooltip="Extra time buffer for bug fixes, revisions, and unexpected issues"
        >
          <div className={styles.rangeWrapper}>
            <input
              type="range"
              id="reworkBuffer"
              className={styles.rangeInput}
              min={0}
              max={0.5}
              step={0.05}
              value={assumptions.reworkBuffer}
              onChange={(e) =>
                onAssumptionsChange('reworkBuffer', Number(e.target.value))
              }
            />
            <span className={styles.rangeLabel}>
              {Math.round(assumptions.reworkBuffer * 100)}%
            </span>
          </div>
        </FormGroup>
      </div>
    </CollapsibleSection>
  );
}
