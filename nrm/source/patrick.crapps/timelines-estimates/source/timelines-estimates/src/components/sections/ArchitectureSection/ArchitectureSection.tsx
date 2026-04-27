import { FrontendChoice, BackendChoice, DatabaseChoice, AuthChoice, AuthzChoice } from '../../../engine/types';
import type { FormState } from '../../../engine/types';
import type { FormAction } from '../../../state/formReducer';
import { CollapsibleSection } from '../../shared/CollapsibleSection/CollapsibleSection';
import { FormGroup } from '../../shared/FormGroup/FormGroup';
import styles from './ArchitectureSection.module.css';

interface ArchitectureSectionProps {
  formState: FormState;
  dispatch: React.Dispatch<FormAction>;
  isOpen: boolean;
  onToggle: () => void;
}

export function ArchitectureSection({
  formState,
  dispatch,
  isOpen,
  onToggle,
}: ArchitectureSectionProps) {
  return (
    <CollapsibleSection title="Architecture" icon="🏗️" isOpen={isOpen} onToggle={onToggle}>
      <div className={styles.fields}>
        <FormGroup label="Frontend" htmlFor="frontend">
          <select
            id="frontend"
            className={styles.select}
            value={formState.frontend}
            onChange={(e) =>
              dispatch({ type: 'SET_FIELD', field: 'frontend', value: e.target.value })
            }
          >
            <option value={FrontendChoice.none}>None</option>
            <option value={FrontendChoice.staticHtml}>Static HTML/CSS</option>
            <option value={FrontendChoice.reactSpa}>React SPA</option>
            <option value={FrontendChoice.reactSpaDesignSystem}>React SPA + Design System</option>
          </select>
        </FormGroup>

        <FormGroup label="Backend" htmlFor="backend">
          <select
            id="backend"
            className={styles.select}
            value={formState.backend}
            onChange={(e) =>
              dispatch({ type: 'SET_FIELD', field: 'backend', value: e.target.value })
            }
          >
            <option value={BackendChoice.none}>None</option>
            <option value={BackendChoice.dotnetApi}>.NET API</option>
            <option value={BackendChoice.nodeApi}>Node.js API</option>
            <option value={BackendChoice.both}>Both (.NET + Node)</option>
          </select>
        </FormGroup>

        <FormGroup label="Database" htmlFor="database">
          <select
            id="database"
            className={styles.select}
            value={formState.database}
            onChange={(e) =>
              dispatch({ type: 'SET_FIELD', field: 'database', value: e.target.value })
            }
          >
            <option value={DatabaseChoice.none}>None</option>
            <option value={DatabaseChoice.sqlServer}>SQL Server</option>
            <option value={DatabaseChoice.cosmosDb}>Cosmos DB</option>
            <option value={DatabaseChoice.both}>Both</option>
          </select>
        </FormGroup>

        <FormGroup label="Authentication" htmlFor="auth">
          <select
            id="auth"
            className={styles.select}
            value={formState.auth}
            onChange={(e) =>
              dispatch({ type: 'SET_FIELD', field: 'auth', value: e.target.value })
            }
          >
            <option value={AuthChoice.none}>None</option>
            <option value={AuthChoice.entraId}>Entra ID</option>
            <option value={AuthChoice.oneLogin}>OneLogin</option>
            <option value={AuthChoice.customAuth}>Custom Auth</option>
          </select>
        </FormGroup>

        <FormGroup label="Authorization" htmlFor="authz">
          <select
            id="authz"
            className={styles.select}
            value={formState.authz}
            onChange={(e) =>
              dispatch({ type: 'SET_FIELD', field: 'authz', value: e.target.value })
            }
          >
            <option value={AuthzChoice.none}>None</option>
            <option value={AuthzChoice.rbacStub}>RBAC Stub</option>
            <option value={AuthzChoice.rbacFull}>Full RBAC</option>
            <option value={AuthzChoice.abac}>ABAC</option>
          </select>
        </FormGroup>
      </div>
    </CollapsibleSection>
  );
}
