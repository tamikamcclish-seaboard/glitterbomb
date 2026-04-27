interface Props {
  label: string;
  value: string;
  subtext?: string;
  icon: string;
  accent?: boolean;
}

export function SummaryCard({ label, value, subtext, icon, accent }: Props) {
  return (
    <div className="bg-white rounded-xl border border-stroke p-5 shadow-sm">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-medium text-body-text/60 uppercase tracking-wide">{label}</p>
          <p className="text-2xl font-bold text-heading mt-1">{value}</p>
          {subtext && <p className="text-xs text-body-text/50 mt-1">{subtext}</p>}
        </div>
        <span className={`material-icons text-2xl ${accent ? 'text-accent' : 'text-primary'}`}>{icon}</span>
      </div>
    </div>
  );
}
