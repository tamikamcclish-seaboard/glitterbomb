import { DocLevel } from '../../../engine/types';
import type { FormState } from '../../../engine/types';
import type { FormAction } from '../../../state/formReducer';
import { CollapsibleSection } from '../../shared/CollapsibleSection/CollapsibleSection';
import { FormGroup } from '../../shared/FormGroup/FormGroup';
import styles from './DocumentationSection.module.css';

interface DocumentationSectionProps {
  formState: FormState;
  dispatch: React.Dispatch<FormAction>;
  isOpen: boolean;
  onToggle: () => void;
}

export function DocumentationSection({
  formState,
  dispatch,
  isOpen,
  onToggle,
}: DocumentationSectionProps) {
  return (
    <CollapsibleSection title="Documentation" icon="📄" isOpen={isOpen} onToggle={onToggle}>
      <div className={styles.fields}>
        <FormGroup label="Documentation Level" htmlFor="docLevel">
          <select
            id="docLevel"
            className={styles.select}
            value={formState.docLevel}
            onChange={(e) =>
              dispatch({ type: 'SET_FIELD', field: 'docLevel', value: e.target.value })
            }
          >
            <option value={DocLevel.minimal}>Minimal</option>
            <option value={DocLevel.standard}>Standard</option>
            <option value={DocLevel.comprehensive}>Comprehensive</option>
            <option value={DocLevel.full}>Full</option>
          </select>
        </FormGroup>
      </div>
    </CollapsibleSection>
  );
}
