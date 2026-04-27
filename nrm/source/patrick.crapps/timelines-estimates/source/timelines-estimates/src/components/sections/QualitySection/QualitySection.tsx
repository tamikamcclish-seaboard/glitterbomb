import { TestingDepth, SecurityAudit, AccessibilityLevel } from '../../../engine/types';
import type { FormState } from '../../../engine/types';
import type { FormAction } from '../../../state/formReducer';
import { CollapsibleSection } from '../../shared/CollapsibleSection/CollapsibleSection';
import { FormGroup } from '../../shared/FormGroup/FormGroup';
import styles from './QualitySection.module.css';

interface QualitySectionProps {
  formState: FormState;
  dispatch: React.Dispatch<FormAction>;
  isOpen: boolean;
  onToggle: () => void;
}

export function QualitySection({
  formState,
  dispatch,
  isOpen,
  onToggle,
}: QualitySectionProps) {
  return (
    <CollapsibleSection title="Quality" icon="🛡️" isOpen={isOpen} onToggle={onToggle}>
      <div className={styles.fields}>
        <FormGroup label="Testing Depth" htmlFor="testingDepth">
          <select
            id="testingDepth"
            className={styles.select}
            value={formState.testingDepth}
            onChange={(e) =>
              dispatch({ type: 'SET_FIELD', field: 'testingDepth', value: e.target.value })
            }
          >
            <option value={TestingDepth.unitOnly}>Unit Only</option>
            <option value={TestingDepth.unitIntegration}>Unit + Integration</option>
            <option value={TestingDepth.unitIntegrationE2e}>Unit + Integration + E2E</option>
            <option value={TestingDepth.full}>Full Stack</option>
          </select>
        </FormGroup>

        <FormGroup label="Security Audit" htmlFor="securityAudit">
          <select
            id="securityAudit"
            className={styles.select}
            value={formState.securityAudit}
            onChange={(e) =>
              dispatch({ type: 'SET_FIELD', field: 'securityAudit', value: e.target.value })
            }
          >
            <option value={SecurityAudit.none}>None</option>
            <option value={SecurityAudit.owaspWeb}>OWASP Web</option>
            <option value={SecurityAudit.owaspWebLlm}>OWASP Web + LLM</option>
            <option value={SecurityAudit.fullAudit}>Full Audit</option>
          </select>
        </FormGroup>

        <FormGroup label="Accessibility Level" htmlFor="accessibility">
          <select
            id="accessibility"
            className={styles.select}
            value={formState.accessibility}
            onChange={(e) =>
              dispatch({ type: 'SET_FIELD', field: 'accessibility', value: e.target.value })
            }
          >
            <option value={AccessibilityLevel.basic}>Basic</option>
            <option value={AccessibilityLevel.wcagAa}>WCAG AA</option>
            <option value={AccessibilityLevel.wcagAaa}>WCAG AAA</option>
          </select>
        </FormGroup>
      </div>
    </CollapsibleSection>
  );
}
