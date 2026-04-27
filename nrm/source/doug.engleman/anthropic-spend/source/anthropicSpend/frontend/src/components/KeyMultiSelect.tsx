import type { KeySummary } from '../store/spendStore';

interface Props { keys: KeySummary[]; selected: string[]; onChange: (keys: string[]) => void; }

export function KeyMultiSelect({ keys, selected, onChange }: Props) {
  const toggle = (id: string) => {
    if (selected.includes(id)) onChange(selected.filter(k => k !== id));
    else onChange([...selected, id]);
  };
  const allSelected = selected.length === 0;
  return (
    <div className="flex flex-wrap gap-2">
      <button onClick={() => onChange([])}
        className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${
          allSelected ? 'bg-primary text-white' : 'bg-white border border-stroke text-body-text hover:border-primary'
        }`}>
        All Keys
      </button>
      {keys.map(k => {
        const active = selected.includes(k.id);
        return (
          <button key={k.id} onClick={() => toggle(k.id)}
            className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${
              active ? 'bg-primary text-white' : 'bg-white border border-stroke text-body-text hover:border-primary'
            }`}>
            {k.displayName ?? k.id.slice(-8)}
          </button>
        );
      })}
    </div>
  );
}
