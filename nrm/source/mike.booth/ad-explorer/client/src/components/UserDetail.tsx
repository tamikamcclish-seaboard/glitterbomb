import { useState, useEffect, type ReactNode } from 'react';
import { getUserDetail } from '../api';
import type { UserDetail as UserDetailType } from '../types';

interface Props {
  samAccountName: string;
  onBack: () => void;
}

export function UserDetail({ samAccountName, onBack }: Props) {
  const [user, setUser] = useState<UserDetailType | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    getUserDetail(samAccountName)
      .then((data) => {
        if (!cancelled) setUser(data);
      })
      .catch(() => {
        if (!cancelled) setError('Failed to load user details');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => { cancelled = true; };
  }, [samAccountName]);

  if (loading) return <div className="loading">Loading user details...</div>;
  if (error) return <div className="error-message">{error}</div>;
  if (!user) return <div className="error-message">User not found</div>;

  return (
    <div className="user-detail">
      <button className="back-button" onClick={onBack}>&larr; Back to results</button>

      <div className="user-header">
        <h2>{user.displayName}</h2>
        <div className="user-badges">
          <span className={`badge ${user.enabled ? 'badge-enabled' : 'badge-disabled'}`}>
            {user.enabled ? 'Enabled' : 'Disabled'}
          </span>
          {user.locked && <span className="badge badge-locked">Locked</span>}
          {user.passwordExpired && <span className="badge badge-warning">Password Expired</span>}
        </div>
      </div>

      <div className="detail-sections">
        <Section title="Identity">
          <Field label="Username" value={user.samAccountName} />
          <Field label="UPN" value={user.userPrincipalName} />
          <Field label="Display Name" value={user.displayName} />
          <Field label="First Name" value={user.givenName} />
          <Field label="Last Name" value={user.surname} />
          <Field label="Employee ID" value={user.employeeID} />
          <Field label="Distinguished Name" value={user.distinguishedName} />
        </Section>

        <Section title="Contact">
          <Field label="Email" value={user.mail} />
          <Field label="Phone" value={user.telephoneNumber} />
          <Field label="Mobile" value={user.mobile} />
        </Section>

        <Section title="Organization">
          <Field label="Title" value={user.title} />
          <Field label="Department" value={user.department} />
          <Field label="Company" value={user.company} />
          <Field label="Manager" value={user.manager} />
        </Section>

        <Section title="Location">
          <Field label="Street" value={user.streetAddress} />
          <Field label="City" value={user.city} />
          <Field label="State" value={user.state} />
          <Field label="Postal Code" value={user.postalCode} />
        </Section>

        <Section title="Account Status">
          <Field label="Created" value={formatDate(user.whenCreated)} />
          <Field label="Modified" value={formatDate(user.whenChanged)} />
          <Field label="Last Logon" value={formatDate(user.lastLogon)} />
          <Field label="Password Last Set" value={formatDate(user.pwdLastSet)} />
          <Field label="Account Expires" value={formatDate(user.accountExpires)} />
          <Field label="Description" value={user.description} />
        </Section>

        <section className="detail-section">
          <h3>Group Memberships ({user.groups.length})</h3>
          {user.groups.length === 0 ? (
            <p className="no-data">No group memberships found</p>
          ) : (
            <table className="groups-table">
              <thead>
                <tr>
                  <th>Group Name</th>
                  <th>Description</th>
                </tr>
              </thead>
              <tbody>
                {user.groups.map((group) => (
                  <tr key={group.distinguishedName}>
                    <td>{group.name}</td>
                    <td>{group.description || '\u2014'}</td>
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

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="detail-section">
      <h3>{title}</h3>
      <div className="field-grid">{children}</div>
    </section>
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
  if (!value) return '';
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
