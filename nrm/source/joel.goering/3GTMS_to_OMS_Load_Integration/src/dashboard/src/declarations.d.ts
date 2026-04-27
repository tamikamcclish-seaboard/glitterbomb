// Type declaration for lucide-react
// lucide-react bundles its own types but the CJS entry needs this shim
// when using verbatimModuleSyntax in bundler mode with older lucide versions
declare module 'lucide-react' {
  import type { FC, SVGProps } from 'react';
  type LucideIcon = FC<SVGProps<SVGSVGElement> & { size?: number | string; strokeWidth?: number | string; }>;
  export const LayoutDashboard: LucideIcon;
  export const Search: LucideIcon;
  export const LogOut: LucideIcon;
  export const Truck: LucideIcon;
  export const CheckCircle: LucideIcon;
  export const AlertTriangle: LucideIcon;
  export const TrendingUp: LucideIcon;
  export const RefreshCw: LucideIcon;
  export const Clock: LucideIcon;
  export const Database: LucideIcon;
  export const Layers: LucideIcon;
  export const XCircle: LucideIcon;
}
