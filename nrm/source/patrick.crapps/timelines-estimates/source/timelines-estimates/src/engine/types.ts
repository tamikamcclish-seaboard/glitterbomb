// engine/types.ts — Pure TypeScript types for the estimation engine
// No React imports. Based on SPEC FR-2 through FR-9.

// --- Const object enums ---

export const ScreensScope = {
  none: "none",
  small: "small",
  medium: "medium",
  large: "large",
  enterprise: "enterprise",
} as const;
export type ScreensScope = (typeof ScreensScope)[keyof typeof ScreensScope];

export const EndpointsScope = {
  none: "none",
  small: "small",
  medium: "medium",
  large: "large",
  enterprise: "enterprise",
} as const;
export type EndpointsScope = (typeof EndpointsScope)[keyof typeof EndpointsScope];

export const Complexity = {
  simple: "simple",
  moderate: "moderate",
  complex: "complex",
  veryComplex: "veryComplex",
} as const;
export type Complexity = (typeof Complexity)[keyof typeof Complexity];

export const FrontendChoice = {
  none: "none",
  staticHtml: "staticHtml",
  reactSpa: "reactSpa",
  reactSpaDesignSystem: "reactSpaDesignSystem",
} as const;
export type FrontendChoice = (typeof FrontendChoice)[keyof typeof FrontendChoice];

export const BackendChoice = {
  none: "none",
  dotnetApi: "dotnetApi",
  nodeApi: "nodeApi",
  both: "both",
} as const;
export type BackendChoice = (typeof BackendChoice)[keyof typeof BackendChoice];

export const DatabaseChoice = {
  none: "none",
  sqlServer: "sqlServer",
  cosmosDb: "cosmosDb",
  both: "both",
} as const;
export type DatabaseChoice = (typeof DatabaseChoice)[keyof typeof DatabaseChoice];

export const AuthChoice = {
  none: "none",
  entraId: "entraId",
  oneLogin: "oneLogin",
  customAuth: "customAuth",
} as const;
export type AuthChoice = (typeof AuthChoice)[keyof typeof AuthChoice];

export const AuthzChoice = {
  none: "none",
  rbacStub: "rbacStub",
  rbacFull: "rbacFull",
  abac: "abac",
} as const;
export type AuthzChoice = (typeof AuthzChoice)[keyof typeof AuthzChoice];

export const ThirdPartyApis = {
  none: "none",
  oneTwo: "oneTwo",
  threeFive: "threeFive",
  sixPlus: "sixPlus",
} as const;
export type ThirdPartyApis = (typeof ThirdPartyApis)[keyof typeof ThirdPartyApis];

export const DataSources = {
  none: "none",
  oneTwo: "oneTwo",
  threeFive: "threeFive",
  sixPlus: "sixPlus",
} as const;
export type DataSources = (typeof DataSources)[keyof typeof DataSources];

export const RealTime = {
  none: "none",
  webhooks: "webhooks",
  fullEventDriven: "fullEventDriven",
} as const;
export type RealTime = (typeof RealTime)[keyof typeof RealTime];

export const TestingDepth = {
  unitOnly: "unitOnly",
  unitIntegration: "unitIntegration",
  unitIntegrationE2e: "unitIntegrationE2e",
  full: "full",
} as const;
export type TestingDepth = (typeof TestingDepth)[keyof typeof TestingDepth];

export const SecurityAudit = {
  none: "none",
  owaspWeb: "owaspWeb",
  owaspWebLlm: "owaspWebLlm",
  fullAudit: "fullAudit",
} as const;
export type SecurityAudit = (typeof SecurityAudit)[keyof typeof SecurityAudit];

export const AccessibilityLevel = {
  basic: "basic",
  wcagAa: "wcagAa",
  wcagAaa: "wcagAaa",
} as const;
export type AccessibilityLevel = (typeof AccessibilityLevel)[keyof typeof AccessibilityLevel];

export const CiCd = {
  none: "none",
  basic: "basic",
  full: "full",
} as const;
export type CiCd = (typeof CiCd)[keyof typeof CiCd];

export const IaC = {
  none: "none",
  bicep: "bicep",
  terraform: "terraform",
  other: "other",
} as const;
export type IaC = (typeof IaC)[keyof typeof IaC];

export const Environments = {
  one: "one",
  two: "two",
  three: "three",
  fourPlus: "fourPlus",
} as const;
export type Environments = (typeof Environments)[keyof typeof Environments];

export const DocLevel = {
  minimal: "minimal",
  standard: "standard",
  comprehensive: "comprehensive",
  full: "full",
} as const;
export type DocLevel = (typeof DocLevel)[keyof typeof DocLevel];

// --- Interfaces ---

export interface WorkflowPhases {
  specify: boolean;
  prototype: boolean;
  classify: boolean;
  plan: boolean;
  tasks: boolean;
  implement: boolean;
  release: boolean;
}

export interface FormState {
  projectName: string;
  projectDescription: string;
  projectDate: string;
  screens: ScreensScope;
  endpoints: EndpointsScope;
  complexity: Complexity;
  frontend: FrontendChoice;
  backend: BackendChoice;
  database: DatabaseChoice;
  auth: AuthChoice;
  authz: AuthzChoice;
  thirdPartyApis: ThirdPartyApis;
  dataSources: DataSources;
  realTime: RealTime;
  testingDepth: TestingDepth;
  securityAudit: SecurityAudit;
  accessibility: AccessibilityLevel;
  workflowPhases: WorkflowPhases;
  cicd: CiCd;
  iac: IaC;
  environments: Environments;
  docLevel: DocLevel;
}

export interface Assumptions {
  hoursPerDay: number;
  aiFactor: number;
  reworkBuffer: number;
}

export interface EstimateLineItem {
  category: string;
  subItem: string;
  baseHours: number;
  adjustedHours: number;
}

export interface EstimateCategoryGroup {
  category: string;
  items: EstimateLineItem[];
  subtotal: number;
}

export interface EstimateResult {
  groups: EstimateCategoryGroup[];
  subtotalHours: number;
  reworkHours: number;
  totalHours: number;
  calendarDays: number;
  startDate: string;
  endDate: string;
}
