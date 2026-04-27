import type { GroupSummary } from '../types';

interface Props {
  groups: GroupSummary[];
  onSelect: (distinguishedName: string) => void;
}

export function GroupList({ groups, onSelect }: Props) {
  return (
    <div>
      <p className="result-count">{groups.length} group{groups.length !== 1 ? 's' : ''} found</p>
      <table className="user-table">
        <thead>
          <tr>
            <th>Group Name</th>
            <th>Description</th>
            <th>Members</th>
          </tr>
        </thead>
        <tbody>
          {groups.map((group) => (
            <tr key={group.distinguishedName} onClick={() => onSelect(group.distinguishedName)}>
              <td>{group.name}</td>
              <td>{group.description || '\u2014'}</td>
              <td>{group.memberCount}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
