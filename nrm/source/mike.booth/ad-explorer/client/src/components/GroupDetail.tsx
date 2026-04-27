import { useState, useEffect } from 'react';
import { getGroupDetail } from '../api';
import type { GroupDetail as GroupDetailType } from '../types';

interface Props {
  distinguishedName: string;
  onBack: () => void;
}

export function GroupDetail({ distinguishedName, onBack }: Props) {
  const [group, setGroup] = useState<GroupDetailType | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    getGroupDetail(distinguishedName)
      .then((data) => {
        if (!cancelled) setGroup(data);
      })
      .catch(() => {
        if (!cancelled) setError('Failed to load group details');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => { cancelled = true; };
  }, [distinguishedName]);

  if (loading) return <div className="loading">Loading group details...</div>;
  if (error) return <div className="error-message">{error}</div>;
  if (!group) return <div className="error-message">Group not found</div>;

  const users = group.members.filter((m) => m.objectType === 'user');
  const nestedGroups = group.members.filter((m) => m.objectType === 'group');

  return (
    <div className="user-detail">
      <button className="back-button" onClick={onBack}>&larr; Back to results</button>

      <div className="user-header">
        <h2>{group.name}</h2>
        <span className="badge badge-enabled">Group</span>
      </div>

      <div className="detail-sections">
        <section className="detail-section">
          <h3>Group Information</h3>
          <div className="field-grid">
            <div className="field">
              <span className="field-label">Name</span>
              <span className="field-value">{group.name}</span>
            </div>
            <div className="field">
              <span className="field-label">Description</span>
              <span className="field-value">{group.description || '\u2014'}</span>
            </div>
            <div className="field">
              <span className="field-label">Managed By</span>
              <span className="field-value">{group.managedBy || '\u2014'}</span>
            </div>
            <div className="field">
              <span className="field-label">Distinguished Name</span>
              <span className="field-value">{group.distinguishedName}</span>
            </div>
            <div className="field">
              <span className="field-label">Created</span>
              <span className="field-value">{formatDate(group.whenCreated)}</span>
            </div>
            <div className="field">
              <span className="field-label">Modified</span>
              <span className="field-value">{formatDate(group.whenChanged)}</span>
            </div>
          </div>
        </section>

        <section className="detail-section">
          <h3>User Members ({users.length})</h3>
          {users.length === 0 ? (
            <p className="no-data">No user members</p>
          ) : (
            <table className="groups-table">
              <thead>
                <tr>
                  <th>Username</th>
                  <th>Display Name</th>
                  <th>Email</th>
                </tr>
              </thead>
              <tbody>
                {users.map((member) => (
                  <tr key={member.samAccountName}>
                    <td>{member.samAccountName}</td>
                    <td>{member.displayName}</td>
                    <td>{member.mail || '\u2014'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>

        {nestedGroups.length > 0 && (
          <section className="detail-section">
            <h3>Nested Groups ({nestedGroups.length})</h3>
            <table className="groups-table">
              <thead>
                <tr>
                  <th>Group Name</th>
                </tr>
              </thead>
              <tbody>
                {nestedGroups.map((member) => (
                  <tr key={member.samAccountName}>
                    <td>{member.displayName || member.samAccountName}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        )}
      </div>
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
