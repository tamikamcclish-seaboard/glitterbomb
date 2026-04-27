import type { FormState } from '../../../engine/types';
import type { FormAction } from '../../../state/formReducer';
import { CollapsibleSection } from '../../shared/CollapsibleSection/CollapsibleSection';
import { FormGroup } from '../../shared/FormGroup/FormGroup';
import styles from './ProjectIdentitySection.module.css';

interface ProjectIdentitySectionProps {
  formState: FormState;
  dispatch: React.Dispatch<FormAction>;
  isOpen: boolean;
  onToggle: () => void;
}

export function ProjectIdentitySection({
  formState,
  dispatch,
  isOpen,
  onToggle,
}: ProjectIdentitySectionProps) {
  return (
    <CollapsibleSection title="Project Identity" icon="📋" isOpen={isOpen} onToggle={onToggle}>
      <div className={styles.fields}>
        <FormGroup
          label="Project Name"
          htmlFor="projectName"
          tooltip="Name of the project to estimate"
          required
        >
          <input
            id="projectName"
            type="text"
            className={styles.input}
            value={formState.projectName}
            maxLength={100}
            required
            onChange={(e) =>
              dispatch({ type: 'SET_FIELD', field: 'projectName', value: e.target.value })
            }
          />
        </FormGroup>

        <FormGroup
          label="Project Description"
          htmlFor="projectDescription"
          tooltip="Brief description of the project scope"
        >
          <textarea
            id="projectDescription"
            className={styles.textarea}
            value={formState.projectDescription}
            maxLength={500}
            onChange={(e) =>
              dispatch({ type: 'SET_FIELD', field: 'projectDescription', value: e.target.value })
            }
          />
        </FormGroup>

        <FormGroup
          label="Project Date"
          htmlFor="projectDate"
          tooltip="Estimate creation date"
        >
          <input
            id="projectDate"
            type="date"
            className={styles.input}
            value={formState.projectDate}
            onChange={(e) =>
              dispatch({ type: 'SET_FIELD', field: 'projectDate', value: e.target.value })
            }
          />
        </FormGroup>
      </div>
    </CollapsibleSection>
  );
}
