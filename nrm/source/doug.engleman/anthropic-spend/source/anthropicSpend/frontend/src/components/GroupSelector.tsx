import type { Group } from '../store/groupStore';

interface Props { groups: Group[]; selected: string | null; onChange: (id: string | null) => void; }

export function GroupSelector({ groups, selected, onChange }: Props) {
  const pills = [
    { id: null as string | null, name: 'All Groups' },
    { id: '__ungrouped__' as string | null, name: 'Ungrouped' },
    ...groups.map(g => ({ id: g.id as string | null, name: g.name })),
  ];
  return (
    <div className="flex flex-wrap gap-2">
      {pills.map(p => {
        const active = selected === p.id;
        return (
          <button key={String(p.id)} onClick={() => onChange(p.id)}
            className={`px-4 py-2 rounded-full text-sm font-medium transition-colors ${
              active ? 'bg-primary text-white' : 'bg-white border border-stroke text-body-text hover:border-primary hover:text-primary'
            }`}>
            {p.name}
          </button>
        );
      })}
    </div>
  );
}
