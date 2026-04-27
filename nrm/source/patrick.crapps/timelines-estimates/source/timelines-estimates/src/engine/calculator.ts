// engine/calculator.ts — Main estimate function (SPEC FR-10 through FR-10D)
// Pure function: no side effects, no React imports, no DOM access.

import type { FormState, Assumptions, EstimateResult, EstimateLineItem, EstimateCategoryGroup } from './types';
import { BASE_HOURS } from './baseHours';
import type { BaseHoursEntry } from './baseHours';
import { getScopeMultiplier, getComplexityMultiplier } from './multipliers';

// Categories where scope multiplier applies (scales with project size)
const SCOPE_SCALED_CATEGORIES = new Set([
  'Frontend',
  'Backend',
  'Database',
  'Auth',
  'Integration',
  'Testing',
]);

// --- Enum → count conversions (Step 2) ---

function getScreenCount(screens: FormState['screens']): number {
  const map: Record<string, number> = { none: 0, small: 2, medium: 6, large: 12, enterprise: 18 };
  return map[screens] ?? 0;
}

function getEndpointCount(endpoints: FormState['endpoints']): number {
  const map: Record<string, number> = { none: 0, small: 3, medium: 10, large: 23, enterprise: 35 };
  return map[endpoints] ?? 0;
}

function getIntegrationCount(value: string): number {
  const map: Record<string, number> = { none: 0, oneTwo: 2, threeFive: 4, sixPlus: 6 };
  return map[value] ?? 0;
}

function getExtraEnvironments(env: FormState['environments']): number {
  const map: Record<string, number> = { one: 0, two: 1, three: 2, fourPlus: 3 };
  return map[env] ?? 0;
}

// --- Line-item selection (Step 1) ---
// Returns 0 to exclude, or a unit multiplier (≥1 for per-unit items).

function getLineItemMultiplier(entry: BaseHoursEntry, formState: FormState): number {
  switch (entry.subItem) {
    // Workflow
    case 'Requirements + SPEC.md':
      return formState.workflowPhases.specify ? 1 : 0;
    case 'PROTOTYPE.md + HTML wireframe':
      return formState.workflowPhases.prototype ? 1 : 0;
    case 'PLATFORM.md':
      return formState.workflowPhases.classify ? 1 : 0;
    case 'PLAN.md':
      return formState.workflowPhases.plan ? 1 : 0;
    case 'TASKS.md':
      return formState.workflowPhases.tasks ? 1 : 0;
    case 'Git ops + deployment':
      return formState.workflowPhases.release ? 1 : 0;

    // Frontend
    case 'React SPA scaffold':
      return formState.frontend === 'reactSpa' || formState.frontend === 'reactSpaDesignSystem' ? 1 : 0;
    case 'Design system integration':
      return formState.frontend === 'reactSpaDesignSystem' ? 1 : 0;
    case 'Per-screen implementation':
      return formState.frontend !== 'none' ? getScreenCount(formState.screens) : 0;

    // Backend
    case 'API scaffold (.NET or Node)':
      if (formState.backend === 'none') return 0;
      return formState.backend === 'both' ? 2 : 1;
    case 'Per-endpoint implementation':
      return formState.backend !== 'none' ? getEndpointCount(formState.endpoints) : 0;

    // Database
    case 'Schema design + migrations':
      if (formState.database === 'none') return 0;
      return formState.database === 'both' ? 2 : 1;

    // Auth
    case 'Entra ID / OneLogin setup':
      return formState.auth !== 'none' ? 1 : 0;
    case 'RBAC full implementation':
      return formState.authz === 'rbacFull' ? 1 : 0;
    case 'ABAC implementation':
      return formState.authz === 'abac' ? 1 : 0;

    // Integration
    case 'Per third-party API':
      return getIntegrationCount(formState.thirdPartyApis);
    case 'Per data source':
      return getIntegrationCount(formState.dataSources);
    case 'Event-driven (SignalR/WS)':
      return formState.realTime === 'fullEventDriven' ? 1 : 0;

    // Testing
    case 'Unit tests':
      return ['unitOnly', 'unitIntegration', 'unitIntegrationE2e', 'full'].includes(formState.testingDepth) ? 1 : 0;
    case 'Integration tests':
      return ['unitIntegration', 'unitIntegrationE2e', 'full'].includes(formState.testingDepth) ? 1 : 0;
    case 'E2E tests':
      return ['unitIntegrationE2e', 'full'].includes(formState.testingDepth) ? 1 : 0;
    case 'Performance tests':
      return formState.testingDepth === 'full' ? 1 : 0;

    // Security
    case 'OWASP Top 10 audit':
      return formState.securityAudit === 'owaspWeb' ? 1 : 0;
    case 'OWASP + LLM audit':
      return formState.securityAudit === 'owaspWebLlm' ? 1 : 0;
    case 'Full audit (+ Snyk + Pen)':
      return formState.securityAudit === 'fullAudit' ? 1 : 0;

    // Deployment
    case 'Basic CI/CD':
      return formState.cicd === 'basic' ? 1 : 0;
    case 'Full CI/CD':
      return formState.cicd === 'full' ? 1 : 0;
    case 'IaC (Bicep/Terraform)':
      return formState.iac !== 'none' ? 1 : 0;
    case 'Per additional environment':
      return getExtraEnvironments(formState.environments);

    // Documentation
    case 'Minimal (README)':
      return formState.docLevel === 'minimal' ? 1 : 0;
    case 'Standard (+ API docs)':
      return formState.docLevel === 'standard' ? 1 : 0;
    case 'Comprehensive (+ Wiki + DD)':
      return formState.docLevel === 'comprehensive' ? 1 : 0;
    case 'Full (+ ADRs)':
      return formState.docLevel === 'full' ? 1 : 0;

    default:
      return 0;
  }
}

// --- Helpers ---

function roundToHalf(value: number): number {
  return Math.round(value * 2) / 2;
}

function addWorkingDays(start: Date, days: number): Date {
  const result = new Date(start);
  let added = 0;
  while (added < days) {
    result.setDate(result.getDate() + 1);
    const dow = result.getDay();
    if (dow !== 0 && dow !== 6) {
      added++;
    }
  }
  return result;
}

// --- Main estimate function ---

export function calculateEstimate(formState: FormState, assumptions: Assumptions): EstimateResult {
  const complexityMult = getComplexityMultiplier(formState.complexity);
  const scopeMult = getScopeMultiplier(formState.screens, formState.endpoints);

  const lineItems: EstimateLineItem[] = [];

  for (const entry of BASE_HOURS) {
    const unitMultiplier = getLineItemMultiplier(entry, formState);
    if (unitMultiplier === 0) continue;

    // Step 3 — Complexity × scope multipliers
    const scaledBase = entry.baseHours * unitMultiplier;
    const applyScopeMult = SCOPE_SCALED_CATEGORIES.has(entry.category);
    const adjustedBase = scaledBase * complexityMult * (applyScopeMult ? scopeMult : 1);

    // Step 4 — AI blend formula (FR-10D)
    let hours: number;
    if (entry.aiAccelerated === 'yes') {
      hours = adjustedBase * assumptions.aiFactor;
    } else if (entry.aiAccelerated === 'partial') {
      hours = adjustedBase * (entry.blendFactor * assumptions.aiFactor + (1 - entry.blendFactor));
    } else {
      hours = adjustedBase;
    }

    // Step 5 — Round to nearest 0.5
    hours = roundToHalf(hours);

    lineItems.push({
      category: entry.category,
      subItem: entry.subItem,
      baseHours: entry.baseHours,
      adjustedHours: hours,
    });
  }

  // Step 9 — Group by category
  const groupMap = new Map<string, EstimateLineItem[]>();
  for (const item of lineItems) {
    if (!groupMap.has(item.category)) {
      groupMap.set(item.category, []);
    }
    groupMap.get(item.category)!.push(item);
  }

  const groups: EstimateCategoryGroup[] = [];
  for (const [category, items] of groupMap) {
    const subtotal = items.reduce((sum, item) => sum + item.adjustedHours, 0);
    groups.push({ category, items, subtotal: roundToHalf(subtotal) });
  }

  // Step 6 — Sum and rework buffer
  const subtotalHours = lineItems.reduce((sum, item) => sum + item.adjustedHours, 0);
  const reworkHours = roundToHalf(subtotalHours * assumptions.reworkBuffer);
  const totalHours = subtotalHours + reworkHours;

  // Step 7 — Calendar days
  const calendarDays = Math.ceil(totalHours / assumptions.hoursPerDay);

  // Step 8 — Date range (working days only)
  const today = new Date();
  const startDate = today.toISOString().split('T')[0];
  const endDateObj = addWorkingDays(today, calendarDays);
  const endDate = endDateObj.toISOString().split('T')[0];

  return {
    groups,
    subtotalHours,
    reworkHours,
    totalHours,
    calendarDays,
    startDate,
    endDate,
  };
}
