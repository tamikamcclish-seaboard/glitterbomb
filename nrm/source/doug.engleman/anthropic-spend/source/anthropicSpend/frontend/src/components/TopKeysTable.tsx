import type { KeySummary } from '../store/spendStore';

interface Props { keys: KeySummary[]; }

export function TopKeysTable({ keys }: Props) {
  if (!keys.length) return <div className="text-body-text/40 text-sm py-4">No key data available</div>;
  const max = Math.max(...keys.map(k => k.spendUsd), 0.0001);
  const total = keys.reduce((s, k) => s + k.spendUsd, 0);
  return (
    <div className="space-y-2">
      {keys.map(k => (
        <div key={k.id} className="flex items-center gap-3">
          <div className="w-36 text-xs font-mono text-body-text/70 truncate" title={k.id}>
            {k.displayName ?? k.id.slice(-12)}
          </div>
          <div className="flex-1 bg-gray-100 rounded-full h-2 relative">
            <div className="bg-primary h-2 rounded-full" style={{ width: `${(k.spendUsd / max) * 100}%` }} />
          </div>
          <div className="w-20 text-right text-xs font-semibold text-body-text">
            ${k.spendUsd.toFixed(4)}
          </div>
          <div className="w-16 text-right text-xs text-body-text/50">
            {((k.spendUsd / total) * 100).toFixed(1)}%
          </div>
        </div>
      ))}
    </div>
  );
}
