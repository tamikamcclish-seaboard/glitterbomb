import type { FormState, WorkflowPhases } from '../../../engine/types';
import type { FormAction } from '../../../state/formReducer';
import { CollapsibleSection } from '../../shared/CollapsibleSection/CollapsibleSection';
import { Tooltip } from '../../shared/Tooltip/Tooltip';
import styles from './WorkflowSection.module.css';

interface WorkflowSectionProps {
  formState: FormState;
  dispatch: React.Dispatch<FormAction>;
  isOpen: boolean;
  onToggle: () => void;
}

const phases: { key: keyof WorkflowPhases; label: string; icon: string }[] = [
  { key: 'specify', label: 'Specify', icon: '🔍' },
  { key: 'prototype', label: 'Prototype', icon: '🖊️' },
  { key: 'classify', label: 'Classify', icon: '🏛️' },
  { key: 'plan', label: 'Plan', icon: '📋' },
  { key: 'tasks', label: 'Tasks', icon: '📌' },
  { key: 'implement', label: 'Implement', icon: '⚡' },
  { key: 'release', label: 'Release', icon: '🚀' },
];

export function WorkflowSection({
  formState,
  dispatch,
  isOpen,
  onToggle,
}: WorkflowSectionProps) {
  const handleToggle = (phaseKey: keyof WorkflowPhases) => {
    dispatch({
      type: 'SET_FIELD',
      field: 'workflowPhases',
      value: {
        ...formState.workflowPhases,
        [phaseKey]: !formState.workflowPhases[phaseKey],
      },
    });
  };

  return (
    <CollapsibleSection title="Workflow Phases" icon="⚙️" isOpen={isOpen} onToggle={onToggle}>
      <div className={styles.fields}>
        <ul className={styles.phaseList}>
          {phases.map((phase) => {
            const isLocked = phase.key === 'implement';
            const labelContent = (
              <>
                <input
                  type="checkbox"
                  id={`phase-${phase.key}`}
                  className={styles.checkbox}
                  checked={formState.workflowPhases[phase.key]}
                  disabled={isLocked}
                  onChange={() => handleToggle(phase.key)}
                />
                <label
                  htmlFor={`phase-${phase.key}`}
                  className={styles.phaseLabel}
                  data-disabled={isLocked}
                >
                  <span className={styles.phaseIcon} aria-hidden="true">
                    {phase.icon}
                  </span>
                  {phase.label}
                </label>
              </>
            );

            return (
              <li key={phase.key} className={styles.phaseItem}>
                {isLocked ? (
                  <Tooltip text="Implementation phase cannot be turned off">
                    {labelContent}
                  </Tooltip>
                ) : (
                  labelContent
                )}
              </li>
            );
          })}
        </ul>
      </div>
    </CollapsibleSection>
  );
}
