import type { ReactNode } from 'react';

interface StatCardProps {
  label: string;
  value: string | number;
  sub?: string;
  icon: ReactNode;
  variant?: 'default' | 'success' | 'warning' | 'danger';
}

const variantClasses: Record<string, string> = {
  default: 'border-gray-200',
  success: 'border-green-400',
  warning: 'border-amber-400',
  danger:  'border-red-400',
};

const iconBg: Record<string, string> = {
  default: 'bg-blue-50 text-blue-600',
  success: 'bg-green-50 text-green-600',
  warning: 'bg-amber-50 text-amber-600',
  danger:  'bg-red-50 text-red-600',
};

export function StatCard({ label, value, sub, icon, variant = 'default' }: StatCardProps) {
  return (
    <div className={`bg-white rounded-xl border-l-4 ${variantClasses[variant]} shadow-sm px-4 py-3 flex items-center gap-3`}>
      <div className={`p-2 rounded-lg ${iconBg[variant]}`}>
        {icon}
      </div>
      <div className="min-w-0">
        <p className="text-xs text-gray-500 font-medium">{label}</p>
        <p className="text-lg font-bold text-gray-900 leading-tight">{value}</p>
        {sub && <p className="text-[11px] text-gray-400 truncate">{sub}</p>}
      </div>
    </div>
  );
}
