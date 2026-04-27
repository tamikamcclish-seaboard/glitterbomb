// engine/baseHours.ts — Complete base hours lookup table (SPEC FR-10A)

export interface BaseHoursEntry {
  category: string;
  subItem: string;
  baseHours: number;
  aiAccelerated: 'yes' | 'partial' | 'no';
  blendFactor: number; // 0–1, meaningful only when aiAccelerated === 'partial'
}

export const BASE_HOURS: readonly BaseHoursEntry[] = [
  // --- Workflow ---
  { category: 'Workflow', subItem: 'Requirements + SPEC.md', baseHours: 4, aiAccelerated: 'no', blendFactor: 0 },
  { category: 'Workflow', subItem: 'PROTOTYPE.md + HTML wireframe', baseHours: 6, aiAccelerated: 'partial', blendFactor: 0.8 },
  { category: 'Workflow', subItem: 'PLATFORM.md', baseHours: 2, aiAccelerated: 'no', blendFactor: 0 },
  { category: 'Workflow', subItem: 'PLAN.md', baseHours: 4, aiAccelerated: 'no', blendFactor: 0 },
  { category: 'Workflow', subItem: 'TASKS.md', baseHours: 2, aiAccelerated: 'no', blendFactor: 0 },
  { category: 'Workflow', subItem: 'Git ops + deployment', baseHours: 3, aiAccelerated: 'partial', blendFactor: 0.8 },

  // --- Frontend ---
  { category: 'Frontend', subItem: 'React SPA scaffold', baseHours: 8, aiAccelerated: 'yes', blendFactor: 0 },
  { category: 'Frontend', subItem: 'Design system integration', baseHours: 6, aiAccelerated: 'yes', blendFactor: 0 },
  { category: 'Frontend', subItem: 'Per-screen implementation', baseHours: 4, aiAccelerated: 'yes', blendFactor: 0 },

  // --- Backend ---
  { category: 'Backend', subItem: 'API scaffold (.NET or Node)', baseHours: 6, aiAccelerated: 'yes', blendFactor: 0 },
  { category: 'Backend', subItem: 'Per-endpoint implementation', baseHours: 2, aiAccelerated: 'yes', blendFactor: 0 },

  // --- Database ---
  { category: 'Database', subItem: 'Schema design + migrations', baseHours: 4, aiAccelerated: 'yes', blendFactor: 0 },

  // --- Auth ---
  { category: 'Auth', subItem: 'Entra ID / OneLogin setup', baseHours: 4, aiAccelerated: 'yes', blendFactor: 0 },
  { category: 'Auth', subItem: 'RBAC full implementation', baseHours: 8, aiAccelerated: 'partial', blendFactor: 0.8 },
  { category: 'Auth', subItem: 'ABAC implementation', baseHours: 12, aiAccelerated: 'partial', blendFactor: 0.7 },

  // --- Integration ---
  { category: 'Integration', subItem: 'Per third-party API', baseHours: 6, aiAccelerated: 'partial', blendFactor: 0.8 },
  { category: 'Integration', subItem: 'Per data source', baseHours: 8, aiAccelerated: 'partial', blendFactor: 0.8 },
  { category: 'Integration', subItem: 'Event-driven (SignalR/WS)', baseHours: 10, aiAccelerated: 'partial', blendFactor: 0.7 },

  // --- Testing ---
  { category: 'Testing', subItem: 'Unit tests', baseHours: 6, aiAccelerated: 'yes', blendFactor: 0 },
  { category: 'Testing', subItem: 'Integration tests', baseHours: 8, aiAccelerated: 'yes', blendFactor: 0 },
  { category: 'Testing', subItem: 'E2E tests', baseHours: 10, aiAccelerated: 'partial', blendFactor: 0.8 },
  { category: 'Testing', subItem: 'Performance tests', baseHours: 8, aiAccelerated: 'no', blendFactor: 0 },

  // --- Security ---
  { category: 'Security', subItem: 'OWASP Top 10 audit', baseHours: 4, aiAccelerated: 'partial', blendFactor: 0.8 },
  { category: 'Security', subItem: 'OWASP + LLM audit', baseHours: 6, aiAccelerated: 'partial', blendFactor: 0.8 },
  { category: 'Security', subItem: 'Full audit (+ Snyk + Pen)', baseHours: 12, aiAccelerated: 'no', blendFactor: 0 },

  // --- Deployment ---
  { category: 'Deployment', subItem: 'Basic CI/CD', baseHours: 3, aiAccelerated: 'yes', blendFactor: 0 },
  { category: 'Deployment', subItem: 'Full CI/CD', baseHours: 6, aiAccelerated: 'yes', blendFactor: 0 },
  { category: 'Deployment', subItem: 'IaC (Bicep/Terraform)', baseHours: 6, aiAccelerated: 'yes', blendFactor: 0 },
  { category: 'Deployment', subItem: 'Per additional environment', baseHours: 2, aiAccelerated: 'yes', blendFactor: 0 },

  // --- Documentation ---
  { category: 'Documentation', subItem: 'Minimal (README)', baseHours: 1, aiAccelerated: 'yes', blendFactor: 0 },
  { category: 'Documentation', subItem: 'Standard (+ API docs)', baseHours: 3, aiAccelerated: 'yes', blendFactor: 0 },
  { category: 'Documentation', subItem: 'Comprehensive (+ Wiki + DD)', baseHours: 6, aiAccelerated: 'yes', blendFactor: 0 },
  { category: 'Documentation', subItem: 'Full (+ ADRs)', baseHours: 10, aiAccelerated: 'yes', blendFactor: 0 },
] as const satisfies readonly BaseHoursEntry[];
