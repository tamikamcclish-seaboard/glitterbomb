import type { FormState, Assumptions, EstimateResult } from '../engine/types';

// --- Display-label lookups for enum fields ---

const displayLabels: Record<string, Record<string, string>> = {
  screens: {
    none: 'None',
    small: 'Small (1–3)',
    medium: 'Medium (4–8)',
    large: 'Large (9–15)',
    enterprise: 'Enterprise (16+)',
  },
  endpoints: {
    none: 'None',
    small: 'Small (1–5)',
    medium: 'Medium (6–15)',
    large: 'Large (16–30)',
    enterprise: 'Enterprise (31+)',
  },
  complexity: {
    simple: 'Simple',
    moderate: 'Moderate',
    complex: 'Complex',
    veryComplex: 'Very Complex',
  },
  frontend: {
    none: 'None',
    staticHtml: 'Static HTML',
    reactSpa: 'React SPA',
    reactSpaDesignSystem: 'React SPA + Design System',
  },
  backend: {
    none: 'None',
    dotnetApi: '.NET API',
    nodeApi: 'Node.js API',
    both: 'Both (.NET + Node.js)',
  },
  database: {
    none: 'None',
    sqlServer: 'SQL Server',
    cosmosDb: 'Cosmos DB',
    both: 'Both (SQL Server + Cosmos DB)',
  },
  auth: {
    none: 'None',
    entraId: 'Entra ID',
    oneLogin: 'OneLogin',
    customAuth: 'Custom Auth',
  },
  authz: {
    none: 'None',
    rbacStub: 'RBAC Stub',
    rbacFull: 'RBAC Full',
    abac: 'ABAC',
  },
  thirdPartyApis: {
    none: 'None',
    oneTwo: '1–2',
    threeFive: '3–5',
    sixPlus: '6+',
  },
  dataSources: {
    none: 'None',
    oneTwo: '1–2',
    threeFive: '3–5',
    sixPlus: '6+',
  },
  realTime: {
    none: 'None',
    webhooks: 'Webhooks',
    fullEventDriven: 'Full Event-Driven',
  },
  testingDepth: {
    unitOnly: 'Unit Only',
    unitIntegration: 'Unit + Integration',
    unitIntegrationE2e: 'Unit + Integration + E2E',
    full: 'Full (Unit + Integration + E2E + Perf)',
  },
  securityAudit: {
    none: 'None',
    owaspWeb: 'OWASP Web',
    owaspWebLlm: 'OWASP Web + LLM',
    fullAudit: 'Full Audit',
  },
  accessibility: {
    basic: 'Basic',
    wcagAa: 'WCAG AA',
    wcagAaa: 'WCAG AAA',
  },
  cicd: {
    none: 'None',
    basic: 'Basic',
    full: 'Full',
  },
  iac: {
    none: 'None',
    bicep: 'Bicep',
    terraform: 'Terraform',
    other: 'Other',
  },
  environments: {
    one: '1',
    two: '2',
    three: '3',
    fourPlus: '4+',
  },
  docLevel: {
    minimal: 'Minimal',
    standard: 'Standard',
    comprehensive: 'Comprehensive',
    full: 'Full',
  },
};

function getDisplayLabel(field: string, value: string): string {
  return displayLabels[field]?.[value] ?? value;
}

// --- Clipboard ---

export async function copyToClipboard(text: string): Promise<void> {
  if (navigator.clipboard?.writeText) {
    return navigator.clipboard.writeText(text);
  }

  // Fallback for HTTP contexts
  const textarea = document.createElement('textarea');
  textarea.textContent = text;
  textarea.style.position = 'fixed';
  textarea.style.opacity = '0';
  document.body.appendChild(textarea);
  textarea.select();

  try {
    const ok = document.execCommand('copy');
    if (!ok) {
      throw new Error('execCommand copy failed');
    }
  } finally {
    document.body.removeChild(textarea);
  }
}

// --- Markdown generation ---

export function generateMarkdown(
  formState: FormState,
  assumptions: Assumptions,
  estimate: EstimateResult,
): string {
  const phaseLabels: Record<string, string> = {
    specify: 'Specify',
    prototype: 'Prototype',
    classify: 'Classify',
    plan: 'Plan',
    tasks: 'Tasks',
    implement: 'Implement',
    release: 'Release',
  };

  const phases = Object.entries(formState.workflowPhases)
    .map(([key, active]) => {
      const label = phaseLabels[key] ?? key;
      return active ? `- [x] ${label}` : `- [ ] ${label}`;
    })
    .join('\n');

  const rows = estimate.groups
    .flatMap((group) =>
      group.items.map(
        (item) => `| ${item.category} | ${item.subItem} | ${item.adjustedHours} |`,
      ),
    )
    .join('\n');

  const reworkPct = Math.round(assumptions.reworkBuffer * 100);
  const aiPct = Math.round(assumptions.aiFactor * 100);

  return `# ${formState.projectName} — Effort Estimate

**Generated:** ${formState.projectDate}
**Tool:** TimeLines-Estimates

## Project

- **Name:** ${formState.projectName}
- **Description:** ${formState.projectDescription}
- **Date:** ${formState.projectDate}

## Selections

- **Screens/Features:** ${getDisplayLabel('screens', formState.screens)}
- **API Endpoints:** ${getDisplayLabel('endpoints', formState.endpoints)}
- **Complexity:** ${getDisplayLabel('complexity', formState.complexity)}
- **Frontend:** ${getDisplayLabel('frontend', formState.frontend)}
- **Backend:** ${getDisplayLabel('backend', formState.backend)}
- **Database:** ${getDisplayLabel('database', formState.database)}
- **Authentication:** ${getDisplayLabel('auth', formState.auth)}
- **Authorization:** ${getDisplayLabel('authz', formState.authz)}
- **Third-Party APIs:** ${getDisplayLabel('thirdPartyApis', formState.thirdPartyApis)}
- **Data Sources:** ${getDisplayLabel('dataSources', formState.dataSources)}
- **Real-Time:** ${getDisplayLabel('realTime', formState.realTime)}
- **Testing Depth:** ${getDisplayLabel('testingDepth', formState.testingDepth)}
- **Security Audit:** ${getDisplayLabel('securityAudit', formState.securityAudit)}
- **Accessibility:** ${getDisplayLabel('accessibility', formState.accessibility)}
- **CI/CD:** ${getDisplayLabel('cicd', formState.cicd)}
- **IaC:** ${getDisplayLabel('iac', formState.iac)}
- **Environments:** ${getDisplayLabel('environments', formState.environments)}
- **Documentation:** ${getDisplayLabel('docLevel', formState.docLevel)}

## Workflow Phases

${phases}

## Estimate Breakdown

| Category | Sub-Item | Hours |
|----------|----------|-------|
${rows}

## Totals

- **Subtotal:** ${estimate.subtotalHours}h
- **Rework Buffer (${reworkPct}%):** ${estimate.reworkHours}h
- **Total: ${estimate.totalHours}h**
- **Calendar Days:** ${estimate.calendarDays}
- **Timeline:** ${estimate.startDate} → ${estimate.endDate}

## Assumptions

- **Hours/day:** ${assumptions.hoursPerDay}
- **AI Acceleration Factor:** ${aiPct}%
- **Rework Buffer:** ${reworkPct}%

---
*Estimates generated by TimeLines-Estimates. Actual effort may vary.*
`;
}

// --- File export ---

export function exportMarkdown(
  formState: FormState,
  assumptions: Assumptions,
  estimate: EstimateResult,
): void {
  const markdown = generateMarkdown(formState, assumptions, estimate);
  const blob = new Blob([markdown], { type: 'text/markdown' });
  const url = URL.createObjectURL(blob);

  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `${formState.projectName}-estimate.md`;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);

  URL.revokeObjectURL(url);
}
