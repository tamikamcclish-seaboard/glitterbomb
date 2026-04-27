import { ThirdPartyApis, DataSources, RealTime } from '../../../engine/types';
import type { FormState } from '../../../engine/types';
import type { FormAction } from '../../../state/formReducer';
import { CollapsibleSection } from '../../shared/CollapsibleSection/CollapsibleSection';
import { FormGroup } from '../../shared/FormGroup/FormGroup';
import styles from './IntegrationSection.module.css';

interface IntegrationSectionProps {
  formState: FormState;
  dispatch: React.Dispatch<FormAction>;
  isOpen: boolean;
  onToggle: () => void;
}

export function IntegrationSection({
  formState,
  dispatch,
  isOpen,
  onToggle,
}: IntegrationSectionProps) {
  return (
    <CollapsibleSection title="Integration" icon="🔌" isOpen={isOpen} onToggle={onToggle}>
      <div className={styles.fields}>
        <FormGroup label="Third-Party APIs" htmlFor="thirdPartyApis">
          <select
            id="thirdPartyApis"
            className={styles.select}
            value={formState.thirdPartyApis}
            onChange={(e) =>
              dispatch({ type: 'SET_FIELD', field: 'thirdPartyApis', value: e.target.value })
            }
          >
            <option value={ThirdPartyApis.none}>None</option>
            <option value={ThirdPartyApis.oneTwo}>1-2 APIs</option>
            <option value={ThirdPartyApis.threeFive}>3-5 APIs</option>
            <option value={ThirdPartyApis.sixPlus}>6+ APIs</option>
          </select>
        </FormGroup>

        <FormGroup label="Data Sources" htmlFor="dataSources">
          <select
            id="dataSources"
            className={styles.select}
            value={formState.dataSources}
            onChange={(e) =>
              dispatch({ type: 'SET_FIELD', field: 'dataSources', value: e.target.value })
            }
          >
            <option value={DataSources.none}>None</option>
            <option value={DataSources.oneTwo}>1-2 Sources</option>
            <option value={DataSources.threeFive}>3-5 Sources</option>
            <option value={DataSources.sixPlus}>6+ Sources</option>
          </select>
        </FormGroup>

        <FormGroup label="Real-Time Requirements" htmlFor="realTime">
          <select
            id="realTime"
            className={styles.select}
            value={formState.realTime}
            onChange={(e) =>
              dispatch({ type: 'SET_FIELD', field: 'realTime', value: e.target.value })
            }
          >
            <option value={RealTime.none}>None</option>
            <option value={RealTime.webhooks}>Webhooks/Polling</option>
            <option value={RealTime.fullEventDriven}>Full Event-Driven</option>
          </select>
        </FormGroup>
      </div>
    </CollapsibleSection>
  );
}
