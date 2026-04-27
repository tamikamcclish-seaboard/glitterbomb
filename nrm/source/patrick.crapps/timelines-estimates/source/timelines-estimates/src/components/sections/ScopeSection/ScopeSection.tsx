import { ScreensScope, EndpointsScope, Complexity } from '../../../engine/types';
import type { FormState } from '../../../engine/types';
import type { FormAction } from '../../../state/formReducer';
import { CollapsibleSection } from '../../shared/CollapsibleSection/CollapsibleSection';
import { FormGroup } from '../../shared/FormGroup/FormGroup';
import styles from './ScopeSection.module.css';

interface ScopeSectionProps {
  formState: FormState;
  dispatch: React.Dispatch<FormAction>;
  isOpen: boolean;
  onToggle: () => void;
}

export function ScopeSection({
  formState,
  dispatch,
  isOpen,
  onToggle,
}: ScopeSectionProps) {
  return (
    <CollapsibleSection title="Scope" icon="📐" isOpen={isOpen} onToggle={onToggle}>
      <div className={styles.fields}>
        <FormGroup label="Number of Screens/Features" htmlFor="screens">
          <select
            id="screens"
            className={styles.select}
            value={formState.screens}
            onChange={(e) =>
              dispatch({ type: 'SET_FIELD', field: 'screens', value: e.target.value })
            }
          >
            <option value={ScreensScope.none}>None</option>
            <option value={ScreensScope.small}>Small (1-2)</option>
            <option value={ScreensScope.medium}>Medium (3-5)</option>
            <option value={ScreensScope.large}>Large (6-10)</option>
            <option value={ScreensScope.enterprise}>Enterprise (11+)</option>
          </select>
        </FormGroup>

        <FormGroup label="Number of API Endpoints" htmlFor="endpoints">
          <select
            id="endpoints"
            className={styles.select}
            value={formState.endpoints}
            onChange={(e) =>
              dispatch({ type: 'SET_FIELD', field: 'endpoints', value: e.target.value })
            }
          >
            <option value={EndpointsScope.none}>None</option>
            <option value={EndpointsScope.small}>Small (1-5)</option>
            <option value={EndpointsScope.medium}>Medium (6-15)</option>
            <option value={EndpointsScope.large}>Large (16-30)</option>
            <option value={EndpointsScope.enterprise}>Enterprise (31+)</option>
          </select>
        </FormGroup>

        <FormGroup
          label="Project Complexity"
          htmlFor="complexity"
          tooltip="Simple = CRUD with minimal logic. Moderate = business rules + validation. Complex = multi-system integration. Very Complex = real-time + ML + advanced."
        >
          <select
            id="complexity"
            className={styles.select}
            value={formState.complexity}
            onChange={(e) =>
              dispatch({ type: 'SET_FIELD', field: 'complexity', value: e.target.value })
            }
          >
            <option value={Complexity.simple}>Simple</option>
            <option value={Complexity.moderate}>Moderate</option>
            <option value={Complexity.complex}>Complex</option>
            <option value={Complexity.veryComplex}>Very Complex</option>
          </select>
        </FormGroup>
      </div>
    </CollapsibleSection>
  );
}
