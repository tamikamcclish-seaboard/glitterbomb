import type { UserSummary } from '../types';

interface Props {
  users: UserSummary[];
  onSelect: (samAccountName: string) => void;
}

export function UserList({ users, onSelect }: Props) {
  return (
    <div>
      <p className="result-count">{users.length} user{users.length !== 1 ? 's' : ''} found</p>
      <table className="user-table">
        <thead>
          <tr>
            <th>Status</th>
            <th>Username</th>
            <th>Display Name</th>
            <th>Email</th>
            <th>Department</th>
            <th>Title</th>
          </tr>
        </thead>
        <tbody>
          {users.map((user) => (
            <tr key={user.samAccountName} onClick={() => onSelect(user.samAccountName)}>
              <td>
                <span className={`status-dot ${user.enabled ? 'enabled' : 'disabled'}`} />
                {user.enabled ? 'Active' : 'Disabled'}
              </td>
              <td>{user.samAccountName}</td>
              <td>{user.displayName}</td>
              <td>{user.mail}</td>
              <td>{user.department}</td>
              <td>{user.title}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
