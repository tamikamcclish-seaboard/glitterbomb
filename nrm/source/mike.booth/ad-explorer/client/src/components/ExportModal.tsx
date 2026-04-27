import { useState } from 'react';

export interface ExportField {
  key: string;
  label: string;
}

const userDetailFields: ExportField[] = [
  { key: 'userPrincipalName', label: 'UPN' },
  { key: 'givenName', label: 'First Name' },
  { key: 'surname', label: 'Last Name' },
  { key: 'telephoneNumber', label: 'Phone' },
  { key: 'mobile', label: 'Mobile' },
  { key: 'company', label: 'Company' },
  { key: 'manager', label: 'Manager' },
  { key: 'employeeID', label: 'Employee ID' },
  { key: 'streetAddress', label: 'Street Address' },
  { key: 'city', label: 'City' },
  { key: 'state', label: 'State' },
  { key: 'postalCode', label: 'Postal Code' },
  { key: 'description', label: 'Description' },
  { key: 'whenCreated', label: 'Created' },
  { key: 'whenChanged', label: 'Changed' },
  { key: 'lastLogon', label: 'Last Logon' },
  { key: 'pwdLastSet', label: 'Password Last Set' },
  { key: 'accountExpires', label: 'Account Expires' },
  { key: 'locked', label: 'Locked' },
  { key: 'passwordExpired', label: 'Password Expired' },
  { key: 'groups', label: 'Groups' },
];

const groupDetailFields: ExportField[] = [
  { key: 'managedBy', label: 'Managed By' },
  { key: 'whenCreated', label: 'Created' },
  { key: 'whenChanged', label: 'Changed' },
  { key: 'members', label: 'Members List' },
];

const computerDetailFields: ExportField[] = [
  { key: 'distinguishedName', label: 'Distinguished Name' },
  { key: 'operatingSystemServicePack', label: 'Service Pack' },
  { key: 'location', label: 'Location' },
  { key: 'managedBy', label: 'Managed By' },
  { key: 'whenCreated', label: 'Created' },
  { key: 'whenChanged', label: 'Changed' },
  { key: 'lastLogon', label: 'Last Logon' },
  { key: 'memberOf', label: 'Member Of' },
];

export interface ExportOptions {
  userFields: string[];
  groupFields: string[];
  computerFields: string[];
}

interface Props {
  hasUsers: boolean;
  hasGroups: boolean;
  hasComputers: boolean;
  onExport: (options: ExportOptions) => void;
  onCancel: () => void;
  loading: boolean;
}

export function ExportModal({ hasUsers, hasGroups, hasComputers, onExport, onCancel, loading }: Props) {
  const [userFields, setUserFields] = useState<Set<string>>(new Set());
  const [groupFields, setGroupFields] = useState<Set<string>>(new Set());
  const [computerFields, setComputerFields] = useState<Set<string>>(new Set());

  const toggle = (set: Set<string>, setter: (s: Set<string>) => void, key: string) => {
    const next = new Set(set);
    if (next.has(key)) next.delete(key);
    else next.add(key);
    setter(next);
  };

  const selectAll = (fields: ExportField[], setter: (s: Set<string>) => void) => {
    setter(new Set(fields.map((f) => f.key)));
  };

  const clearAll = (setter: (s: Set<string>) => void) => {
    setter(new Set());
  };

  const hasDetailSelections = userFields.size > 0 || groupFields.size > 0 || computerFields.size > 0;

  const handleExport = () => {
    onExport({
      userFields: [...userFields],
      groupFields: [...groupFields],
      computerFields: [...computerFields],
    });
  };

  return (
    <div className="modal-overlay" onClick={onCancel}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <h2>Export to Excel</h2>
        <p className="modal-subtitle">
          Summary data is always included. Select additional detail fields below.
        </p>

        {hasUsers && (
          <FieldSection
            title="User Detail Fields"
            fields={userDetailFields}
            selected={userFields}
            onToggle={(key) => toggle(userFields, setUserFields, key)}
            onSelectAll={() => selectAll(userDetailFields, setUserFields)}
            onClearAll={() => clearAll(setUserFields)}
          />
        )}

        {hasGroups && (
          <FieldSection
            title="Group Detail Fields"
            fields={groupDetailFields}
            selected={groupFields}
            onToggle={(key) => toggle(groupFields, setGroupFields, key)}
            onSelectAll={() => selectAll(groupDetailFields, setGroupFields)}
            onClearAll={() => clearAll(setGroupFields)}
          />
        )}

        {hasComputers && (
          <FieldSection
            title="Server Detail Fields"
            fields={computerDetailFields}
            selected={computerFields}
            onToggle={(key) => toggle(computerFields, setComputerFields, key)}
            onSelectAll={() => selectAll(computerDetailFields, setComputerFields)}
            onClearAll={() => clearAll(setComputerFields)}
          />
        )}

        <div className="modal-actions">
          <button className="modal-btn modal-btn-secondary" onClick={onCancel} disabled={loading}>
            Cancel
          </button>
          <button className="modal-btn modal-btn-primary" onClick={handleExport} disabled={loading}>
            {loading
              ? hasDetailSelections
                ? 'Fetching details...'
                : 'Exporting...'
              : hasDetailSelections
                ? 'Fetch Details & Export'
                : 'Export Summary Only'}
          </button>
        </div>
      </div>
    </div>
  );
}

function FieldSection({
  title,
  fields,
  selected,
  onToggle,
  onSelectAll,
  onClearAll,
}: {
  title: string;
  fields: ExportField[];
  selected: Set<string>;
  onToggle: (key: string) => void;
  onSelectAll: () => void;
  onClearAll: () => void;
}) {
  return (
    <div className="field-section">
      <div className="field-section-header">
        <h3>{title}</h3>
        <div className="field-section-actions">
          <button type="button" onClick={onSelectAll}>All</button>
          <button type="button" onClick={onClearAll}>None</button>
        </div>
      </div>
      <div className="field-checkboxes">
        {fields.map((f) => (
          <label key={f.key} className="field-checkbox">
            <input
              type="checkbox"
              checked={selected.has(f.key)}
              onChange={() => onToggle(f.key)}
            />
            {f.label}
          </label>
        ))}
      </div>
    </div>
  );
}
