/**
 * Settings panel for user preferences
 */

import React from 'react';
import {
  Button,
  RadioGroup,
  Radio,
  Checkbox,
  Dropdown,
  Option,
  Label,
} from '@fluentui/react-components';
import { ArrowLeftRegular } from '@fluentui/react-icons';
import { useAppStore } from '../../store/store';
import { ContractType, DealSide, RiskTolerance } from '../../models/analysis';

export const SettingsPanel: React.FC = () => {
  const { settings, updateSettings, setView, userName, userRole } =
    useAppStore();

  return (
    <div>
      <Button
        appearance="subtle"
        icon={<ArrowLeftRegular />}
        onClick={() => setView('summary')}
        size="small"
        style={{ marginBottom: '12px' }}
      >
        Back
      </Button>

      <h3 style={{ fontSize: '15px', fontWeight: 600, marginBottom: '16px' }}>
        Settings
      </h3>

      {/* Analysis preferences */}
      <div className="section-header">ANALYSIS PREFERENCES</div>

      <div style={{ marginBottom: '16px' }}>
        <Label style={{ fontSize: '13px', fontWeight: 500, marginBottom: '4px', display: 'block' }}>
          Risk Tolerance Profile
        </Label>
        <RadioGroup
          value={settings.riskTolerance}
          onChange={(_, data) =>
            updateSettings({ riskTolerance: data.value as RiskTolerance })
          }
        >
          <Radio value={RiskTolerance.Conservative} label="Conservative (flag more)" />
          <Radio value={RiskTolerance.Standard} label="Standard" />
          <Radio value={RiskTolerance.Permissive} label="Permissive (flag less)" />
        </RadioGroup>
      </div>

      <div style={{ marginBottom: '16px' }}>
        <Label style={{ fontSize: '13px', fontWeight: 500, marginBottom: '4px', display: 'block' }}>
          Contract Type Default
        </Label>
        <Dropdown
          value={contractTypeLabel(settings.contractType)}
          onOptionSelect={(_, data) =>
            updateSettings({ contractType: data.optionValue as ContractType })
          }
          style={{ width: '100%' }}
        >
          <Option value={ContractType.MSA}>Master Services Agreement</Option>
          <Option value={ContractType.NDA}>Non-Disclosure Agreement</Option>
          <Option value={ContractType.SaaS}>SaaS Agreement</Option>
          <Option value={ContractType.SOW}>Statement of Work</Option>
          <Option value={ContractType.Vendor}>Vendor Agreement</Option>
          <Option value={ContractType.Employment}>Employment Agreement</Option>
          <Option value={ContractType.Lease}>Lease Agreement</Option>
          <Option value={ContractType.Other}>Other</Option>
        </Dropdown>
      </div>

      <div style={{ marginBottom: '16px' }}>
        <Label style={{ fontSize: '13px', fontWeight: 500, marginBottom: '4px', display: 'block' }}>
          Deal Side Default
        </Label>
        <Dropdown
          value={dealSideLabel(settings.dealSide)}
          onOptionSelect={(_, data) =>
            updateSettings({ dealSide: data.optionValue as DealSide })
          }
          style={{ width: '100%' }}
        >
          <Option value={DealSide.CustomerFacing}>Customer-facing</Option>
          <Option value={DealSide.VendorFacing}>Vendor-facing</Option>
          <Option value={DealSide.Bilateral}>Bilateral</Option>
        </Dropdown>
      </div>

      <hr className="divider" />

      {/* Notification preferences */}
      <div className="section-header">NOTIFICATION PREFERENCES</div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '16px' }}>
        <Checkbox
          checked={settings.autoAnalyze}
          onChange={(_, data) =>
            updateSettings({ autoAnalyze: !!data.checked })
          }
          label="Auto-analyze on document open"
        />
        <Checkbox
          checked={settings.showNotifications}
          onChange={(_, data) =>
            updateSettings({ showNotifications: !!data.checked })
          }
          label="Show desktop notifications"
        />
        <Checkbox
          checked={settings.emailSummary}
          onChange={(_, data) =>
            updateSettings({ emailSummary: !!data.checked })
          }
          label="Email summary after analysis"
        />
      </div>

      <hr className="divider" />

      {/* Account */}
      <div className="section-header">ACCOUNT</div>
      <div style={{ fontSize: '13px', marginBottom: '16px' }}>
        <p>
          Signed in as:{' '}
          <strong>{userName || 'Not signed in'}</strong>
        </p>
        <p>
          Role: <strong>{userRole || 'Unknown'}</strong>
        </p>
      </div>

      <hr className="divider" />

      <div className="action-row">
        <Button appearance="primary" size="small" onClick={() => setView('summary')}>
          Save Settings
        </Button>
        <Button
          appearance="subtle"
          size="small"
          onClick={() =>
            updateSettings({
              contractType: ContractType.MSA,
              dealSide: DealSide.CustomerFacing,
              riskTolerance: RiskTolerance.Standard,
              autoAnalyze: true,
              showNotifications: true,
              emailSummary: false,
            })
          }
        >
          Reset to Defaults
        </Button>
      </div>
    </div>
  );
};

function contractTypeLabel(type: ContractType): string {
  const map: Record<ContractType, string> = {
    [ContractType.MSA]: 'Master Services Agreement',
    [ContractType.NDA]: 'Non-Disclosure Agreement',
    [ContractType.SaaS]: 'SaaS Agreement',
    [ContractType.SOW]: 'Statement of Work',
    [ContractType.Vendor]: 'Vendor Agreement',
    [ContractType.Employment]: 'Employment Agreement',
    [ContractType.Lease]: 'Lease Agreement',
    [ContractType.Other]: 'Other',
  };
  return map[type];
}

function dealSideLabel(side: DealSide): string {
  const map: Record<DealSide, string> = {
    [DealSide.CustomerFacing]: 'Customer-facing',
    [DealSide.VendorFacing]: 'Vendor-facing',
    [DealSide.Bilateral]: 'Bilateral',
  };
  return map[side];
}
