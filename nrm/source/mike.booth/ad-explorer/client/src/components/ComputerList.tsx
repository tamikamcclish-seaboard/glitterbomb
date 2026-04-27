import type { ComputerSummary } from '../types';

interface Props {
  computers: ComputerSummary[];
  onSelect: (name: string) => void;
}

export function ComputerList({ computers, onSelect }: Props) {
  return (
    <div>
      <p className="result-count">{computers.length} server{computers.length !== 1 ? 's' : ''} found</p>
      <table className="user-table">
        <thead>
          <tr>
            <th>Status</th>
            <th>Name</th>
            <th>DNS Host Name</th>
            <th>Operating System</th>
            <th>OS Version</th>
            <th>Description</th>
          </tr>
        </thead>
        <tbody>
          {computers.map((c) => (
            <tr key={c.name} onClick={() => onSelect(c.name)}>
              <td>
                <span className={`status-dot ${c.enabled ? 'enabled' : 'disabled'}`} />
                {c.enabled ? 'Active' : 'Disabled'}
              </td>
              <td>{c.name}</td>
              <td>{c.dnsHostName}</td>
              <td>{c.operatingSystem}</td>
              <td>{c.operatingSystemVersion}</td>
              <td>{c.description || '\u2014'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
