import type { Group } from '../store/groupStore';

interface Props {
  keyId: string;
  currentGroupId: string | null;
  groups: Group[];
  onChange: (keyId: string, groupId: string | null) => void;
}

export function InlineGroupDropdown({ keyId, currentGroupId, groups, onChange }: Props) {
  return (
    <select
      value={currentGroupId ?? ''}
      onChange={e => onChange(keyId, e.target.value === '' ? null : e.target.value)}
      className="border border-stroke rounded px-2 py-1 text-sm text-body-text focus:border-primary focus:outline-none bg-white"
      aria-label="Assign group"
    >
      <option value="">— Ungrouped —</option>
      {groups.map(g => <option key={g.id} value={g.id}>{g.name}</option>)}
    </select>
  );
}
