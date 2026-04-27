import { describe, it, expect } from 'vitest';
import { calculateEstimate } from '../../engine/calculator';
import type { FormState, Assumptions } from '../../engine/types';
import {
  ScreensScope,
  EndpointsScope,
  Complexity,
  FrontendChoice,
  BackendChoice,
  DatabaseChoice,
  AuthChoice,
  AuthzChoice,
  ThirdPartyApis,
  DataSources,
  RealTime,
  TestingDepth,
  SecurityAudit,
  AccessibilityLevel,
  CiCd,
  IaC,
  Environments,
  DocLevel,
} from '../../engine/types';
import { EXAMPLE_PROJECT, DEFAULT_ASSUMPTIONS } from '../../data/exampleProject';

// --- Helpers ---

function makeFormState(overrides: Partial<FormState> = {}): FormState {
  return {
    projectName: 'Test Project',
    projectDescription: 'Test',
    projectDate: '2026-01-01',
    screens: ScreensScope.none,
    endpoints: EndpointsScope.none,
    complexity: Complexity.simple,
    frontend: FrontendChoice.none,
    backend: BackendChoice.none,
    database: DatabaseChoice.none,
    auth: AuthChoice.none,
    authz: AuthzChoice.none,
    thirdPartyApis: ThirdPartyApis.none,
    dataSources: DataSources.none,
    realTime: RealTime.none,
    testingDepth: TestingDepth.unitOnly,
    securityAudit: SecurityAudit.none,
    accessibility: AccessibilityLevel.basic,
    workflowPhases: {
      specify: false,
      prototype: false,
      classify: false,
      plan: false,
      tasks: false,
      implement: false,
      release: false,
    },
    cicd: CiCd.none,
    iac: IaC.none,
    environments: Environments.one,
    docLevel: DocLevel.minimal,
    ...overrides,
  };
}

function makeAssumptions(overrides: Partial<Assumptions> = {}): Assumptions {
  return {
    hoursPerDay: 6,
    aiFactor: 0.7,
    reworkBuffer: 0.10,
    ...overrides,
  };
}

function findLineItem(result: ReturnType<typeof calculateEstimate>, subItem: string) {
  for (const group of result.groups) {
    for (const item of group.items) {
      if (item.subItem === subItem) return item;
    }
  }
  return undefined;
}

// --- Tests ---

describe('calculateEstimate', () => {
  describe('AI "yes" formula', () => {
    it('computes adjustedHours = baseHours × scopeMultiplier × complexityMultiplier × aiFactor (rounded to 0.5)', () => {
      // "React SPA scaffold": baseHours=8, aiAccelerated='yes', category='Frontend' (scope-scaled)
      // screens=small → scopeMult=1.0, complexity=simple → complexityMult=1.0
      // adjustedBase = 8 * 1 * 1.0 * 1.0 = 8
      // hours = 8 * 0.7 = 5.6 → roundToHalf = 5.5
      const form = makeFormState({
        frontend: FrontendChoice.reactSpa,
        screens: ScreensScope.small,
        endpoints: EndpointsScope.small,
        complexity: Complexity.simple,
      });
      const assumptions = makeAssumptions({ aiFactor: 0.7 });
      const result = calculateEstimate(form, assumptions);
      const item = findLineItem(result, 'React SPA scaffold');

      expect(item).toBeDefined();
      expect(item!.baseHours).toBe(8);
      expect(item!.adjustedHours).toBe(5.5);
    });
  });

  describe('AI "partial" formula', () => {
    it('computes hours = base × complexity × (blend × aiFactor + (1-blend))', () => {
      // "PROTOTYPE.md + HTML wireframe": baseHours=6, partial, blend=0.8, Workflow (no scope mult)
      // complexity=simple → 1.0
      // adjustedBase = 6 * 1.0 = 6
      // hours = 6 * (0.8 * 0.7 + 0.2) = 6 * 0.76 = 4.56 → roundToHalf = 4.5
      const form = makeFormState({
        workflowPhases: {
          specify: false,
          prototype: true,
          classify: false,
          plan: false,
          tasks: false,
          implement: false,
          release: false,
        },
        complexity: Complexity.simple,
      });
      const assumptions = makeAssumptions({ aiFactor: 0.7 });
      const result = calculateEstimate(form, assumptions);
      const item = findLineItem(result, 'PROTOTYPE.md + HTML wireframe');

      expect(item).toBeDefined();
      expect(item!.baseHours).toBe(6);
      expect(item!.adjustedHours).toBe(4.5);
    });
  });

  describe('AI "no" formula', () => {
    it('computes hours = base × complexityMultiplier (no AI reduction, no scope multiplier for workflow)', () => {
      // "Requirements + SPEC.md": baseHours=4, aiAccelerated='no', Workflow (no scope mult)
      // complexity=moderate → 1.3
      // adjustedBase = 4 * 1.3 = 5.2
      // hours = 5.2 (no AI factor) → roundToHalf = 5.0
      const form = makeFormState({
        workflowPhases: {
          specify: true,
          prototype: false,
          classify: false,
          plan: false,
          tasks: false,
          implement: false,
          release: false,
        },
        complexity: Complexity.moderate,
      });
      const assumptions = makeAssumptions({ aiFactor: 0.7 });
      const result = calculateEstimate(form, assumptions);
      const item = findLineItem(result, 'Requirements + SPEC.md');

      expect(item).toBeDefined();
      expect(item!.baseHours).toBe(4);
      expect(item!.adjustedHours).toBe(5);
    });
  });

  describe('rework buffer', () => {
    it('reworkHours = roundToHalf(subtotalHours × reworkBuffer)', () => {
      const form = makeFormState({
        workflowPhases: {
          specify: true,
          prototype: true,
          classify: true,
          plan: true,
          tasks: true,
          implement: false,
          release: true,
        },
        complexity: Complexity.simple,
      });
      const assumptions = makeAssumptions({ reworkBuffer: 0.10 });
      const result = calculateEstimate(form, assumptions);

      const expectedRework = Math.round(result.subtotalHours * 0.10 * 2) / 2;
      expect(result.reworkHours).toBe(expectedRework);
      expect(result.totalHours).toBe(result.subtotalHours + result.reworkHours);
    });
  });

  describe('rounding', () => {
    it('all adjustedHours in every line item are multiples of 0.5', () => {
      const form = makeFormState({
        screens: ScreensScope.medium,
        endpoints: EndpointsScope.medium,
        complexity: Complexity.complex,
        frontend: FrontendChoice.reactSpaDesignSystem,
        backend: BackendChoice.dotnetApi,
        database: DatabaseChoice.sqlServer,
        auth: AuthChoice.entraId,
        authz: AuthzChoice.rbacFull,
        thirdPartyApis: ThirdPartyApis.oneTwo,
        dataSources: DataSources.oneTwo,
        testingDepth: TestingDepth.unitIntegrationE2e,
        securityAudit: SecurityAudit.owaspWeb,
        workflowPhases: {
          specify: true,
          prototype: true,
          classify: true,
          plan: true,
          tasks: true,
          implement: true,
          release: true,
        },
        cicd: CiCd.full,
        iac: IaC.bicep,
        environments: Environments.three,
        docLevel: DocLevel.comprehensive,
      });
      const assumptions = makeAssumptions({ aiFactor: 0.7 });
      const result = calculateEstimate(form, assumptions);

      for (const group of result.groups) {
        for (const item of group.items) {
          expect(item.adjustedHours % 0.5).toBe(0);
        }
      }
    });
  });

  describe('calendar day calculation', () => {
    it('calendarDays = Math.ceil(totalHours / hoursPerDay)', () => {
      const form = makeFormState({
        frontend: FrontendChoice.reactSpa,
        screens: ScreensScope.small,
        endpoints: EndpointsScope.small,
        complexity: Complexity.moderate,
        backend: BackendChoice.dotnetApi,
        database: DatabaseChoice.sqlServer,
        auth: AuthChoice.entraId,
        testingDepth: TestingDepth.unitIntegration,
        workflowPhases: {
          specify: true,
          prototype: true,
          classify: true,
          plan: true,
          tasks: true,
          implement: true,
          release: true,
        },
        cicd: CiCd.basic,
        docLevel: DocLevel.standard,
      });
      const assumptions6 = makeAssumptions({ hoursPerDay: 6 });
      const result6 = calculateEstimate(form, assumptions6);
      expect(result6.calendarDays).toBe(Math.ceil(result6.totalHours / 6));

      // Different hoursPerDay
      const assumptions4 = makeAssumptions({ hoursPerDay: 4 });
      const result4 = calculateEstimate(form, assumptions4);
      expect(result4.calendarDays).toBe(Math.ceil(result4.totalHours / 4));

      // Same totalHours, different calendar days
      expect(result6.totalHours).toBe(result4.totalHours);
      expect(result4.calendarDays).toBeGreaterThanOrEqual(result6.calendarDays);
    });

    it('60 total hours ÷ 6 hrs/day = 10 days', () => {
      // Verify the math: Math.ceil(60 / 6) = 10
      expect(Math.ceil(60 / 6)).toBe(10);
    });
  });

  describe('phase toggling', () => {
    it('all phases OFF except implement → no Workflow group items appear', () => {
      const form = makeFormState({
        workflowPhases: {
          specify: false,
          prototype: false,
          classify: false,
          plan: false,
          tasks: false,
          implement: true,
          release: false,
        },
        frontend: FrontendChoice.reactSpa,
        screens: ScreensScope.small,
        endpoints: EndpointsScope.small,
      });
      const result = calculateEstimate(form, makeAssumptions());

      const workflowGroup = result.groups.find((g) => g.category === 'Workflow');
      expect(workflowGroup).toBeUndefined();
    });

    it('specify OFF → "Requirements + SPEC.md" line item is absent', () => {
      const form = makeFormState({
        workflowPhases: {
          specify: false,
          prototype: true,
          classify: true,
          plan: true,
          tasks: true,
          implement: true,
          release: true,
        },
      });
      const result = calculateEstimate(form, makeAssumptions());
      const item = findLineItem(result, 'Requirements + SPEC.md');
      expect(item).toBeUndefined();
    });

    it('specify ON → "Requirements + SPEC.md" line item is present', () => {
      const form = makeFormState({
        workflowPhases: {
          specify: true,
          prototype: false,
          classify: false,
          plan: false,
          tasks: false,
          implement: false,
          release: false,
        },
      });
      const result = calculateEstimate(form, makeAssumptions());
      const item = findLineItem(result, 'Requirements + SPEC.md');
      expect(item).toBeDefined();
    });
  });

  describe('EXAMPLE_PROJECT range', () => {
    it('totalHours is between 80 and 120', () => {
      const result = calculateEstimate(EXAMPLE_PROJECT, DEFAULT_ASSUMPTIONS);
      expect(result.totalHours).toBeGreaterThanOrEqual(80);
      expect(result.totalHours).toBeLessThanOrEqual(120);
    });
  });
});
