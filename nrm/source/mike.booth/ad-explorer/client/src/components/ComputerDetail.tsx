import { useState, useEffect } from 'react';
import { getComputerDetail } from '../api';
import type { ComputerDetail as ComputerDetailType } from '../types';

interface Props {
  computerName: string;
  onBack: () => void;
}

export function ComputerDetail({ computerName, onBack }: Props) {
  const [computer, setComputer] = useState<ComputerDetailType | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    getComputerDetail(computerName)
      .then((data) => {
        if (!cancelled) setComputer(data);
      })
      .catch(() => {
        if (!cancelled) setError('Failed to load computer details');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => { cancelled = true; };
  }, [computerName]);

  if (loading) return <div className="loading">Loading computer details...</div>;
  if (error) return <div className="error-message">{error}</div>;
  if (!computer) return <div className="error-message">Computer not found</div>;

  return (
    <div className="user-detail">
      <button className="back-button" onClick={onBack}>&larr; Back to results</button>

      <div className="user-header">
        <h2>{computer.name}</h2>
        <div className="user-badges">
          <span className="badge badge-enabled">Server</span>
          <span className={`badge ${computer.enabled ? 'badge-enabled' : 'badge-disabled'}`}>
            {computer.enabled ? 'Enabled' : 'Disabled'}
          </span>
        </div>
      </div>

      <div className="detail-sections">
        <section className="detail-section">
          <h3>Computer Information</h3>
          <div className="field-grid">
            <Field label="Name" value={computer.name} />
            <Field label="DNS Host Name" value={computer.dnsHostName} />
            <Field label="Operating System" value={computer.operatingSystem} />
            <Field label="OS Version" value={computer.operatingSystemVersion} />
            <Field label="Service Pack" value={computer.operatingSystemServicePack} />
            <Field label="Description" value={computer.description} />
            <Field label="Location" value={computer.location} />
            <Field label="Managed By" value={computer.managedBy} />
            <Field label="Distinguished Name" value={computer.distinguishedName} />
          </div>
        </section>

        <section className="detail-section">
          <h3>Account Status</h3>
          <div className="field-grid">
            <Field label="Created" value={formatDate(computer.whenCreated)} />
            <Field label="Modified" value={formatDate(computer.whenChanged)} />
            <Field label="Last Logon" value={formatDate(computer.lastLogon)} />
          </div>
        </section>

        <section className="detail-section">
          <h3>Group Memberships ({computer.memberOf.length})</h3>
          {computer.memberOf.length === 0 ? (
            <p className="no-data">No group memberships found</p>
          ) : (
            <table className="groups-table">
              <thead>
                <tr>
                  <th>Group Name</th>
                </tr>
              </thead>
              <tbody>
                {computer.memberOf.map((group) => (
                  <tr key={group}>
                    <td>{group}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
      </div>
    </div>
  );
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div className="field">
      <span className="field-label">{label}</span>
      <span className="field-value">{value || '\u2014'}</span>
    </div>
  );
}

function formatDate(value: string): string {
  if (!value) return '\u2014';
  try {
    return new Date(value).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return value;
  }
}
