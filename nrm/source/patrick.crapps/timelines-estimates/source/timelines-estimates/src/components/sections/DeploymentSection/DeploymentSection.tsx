import { CiCd, IaC, Environments } from '../../../engine/types';
import type { FormState } from '../../../engine/types';
import type { FormAction } from '../../../state/formReducer';
import { CollapsibleSection } from '../../shared/CollapsibleSection/CollapsibleSection';
import { FormGroup } from '../../shared/FormGroup/FormGroup';
import styles from './DeploymentSection.module.css';

interface DeploymentSectionProps {
  formState: FormState;
  dispatch: React.Dispatch<FormAction>;
  isOpen: boolean;
  onToggle: () => void;
}

export function DeploymentSection({
  formState,
  dispatch,
  isOpen,
  onToggle,
}: DeploymentSectionProps) {
  return (
    <CollapsibleSection title="Deployment" icon="🚀" isOpen={isOpen} onToggle={onToggle}>
      <div className={styles.fields}>
        <FormGroup label="CI/CD Level" htmlFor="cicd">
          <select
            id="cicd"
            className={styles.select}
            value={formState.cicd}
            onChange={(e) =>
              dispatch({ type: 'SET_FIELD', field: 'cicd', value: e.target.value })
            }
          >
            <option value={CiCd.none}>None</option>
            <option value={CiCd.basic}>Basic</option>
            <option value={CiCd.full}>Full</option>
          </select>
        </FormGroup>

        <FormGroup label="Infrastructure as Code" htmlFor="iac">
          <select
            id="iac"
            className={styles.select}
            value={formState.iac}
            onChange={(e) =>
              dispatch({ type: 'SET_FIELD', field: 'iac', value: e.target.value })
            }
          >
            <option value={IaC.none}>None</option>
            <option value={IaC.bicep}>Bicep</option>
            <option value={IaC.terraform}>Terraform</option>
            <option value={IaC.other}>Other</option>
          </select>
        </FormGroup>

        <FormGroup label="Environments" htmlFor="environments">
          <select
            id="environments"
            className={styles.select}
            value={formState.environments}
            onChange={(e) =>
              dispatch({ type: 'SET_FIELD', field: 'environments', value: e.target.value })
            }
          >
            <option value={Environments.one}>1</option>
            <option value={Environments.two}>2</option>
            <option value={Environments.three}>3</option>
            <option value={Environments.fourPlus}>4+</option>
          </select>
        </FormGroup>
      </div>
    </CollapsibleSection>
  );
}
