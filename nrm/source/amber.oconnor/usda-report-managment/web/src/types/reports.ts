export type ReportProgram = 'MPR' | 'MARS'
export type ReportFrequency = 'Daily' | 'Weekly' | 'Monthly' | 'Quarterly' | 'Annually' | 'As Released'
export type ReportStatus = 'Active' | 'Inactive'

export interface UsdaReport {
  reportId: string          // GUID
  reportName: string
  reportProgram: ReportProgram
  usdaCategory: string
  sourceUrl: string
  description: string
  frequency: ReportFrequency
  dataStartDate: string     // ISO date string
  status: ReportStatus
  addedDate: string         // ISO date string
  addedByUpn: string
  addedByDisplayName: string
  slugId: string
  slugNumber: string        // string in .NET model
  browserUrl: string | null
}

export interface ReportInactivation {
  inactivationId: string
  reportId: string
  inactivatedDate: string
  inactivatedByUpn: string
  inactivatedByDisplayName: string
  reason: string
}

export interface InactiveReportView extends UsdaReport {
  inactivation: ReportInactivation
}

export interface AddReportFormValues {
  reportName: string
  reportProgram: ReportProgram | ''
  usdaCategory: string
  sourceUrl: string
  description: string
  frequency: ReportFrequency | ''
  dataStartDate: string
}

export interface AddReportPayload {
  reportName: string
  reportProgram: ReportProgram
  usdaCategory: string
  sourceUrl: string
  description: string
  frequency: ReportFrequency
  dataStartDate: string
}

export interface InactivateReportPayload {
  reason: string
}

export interface TriggerResponse {
  triggered: boolean
  runId: string | null
  message?: string
}

export interface RunStatusResponse {
  runId: string
  status: string
}

export interface ErrorResponse {
  error: string
  code: string
  details?: Record<string, string[]>
}

// SWA auth types
export interface SwaUserDetails {
  userId: string
  userDetails: string      // email/UPN
  userRoles: string[]
  claims: Array<{ typ: string; val: string }>
  identityProvider: string
}

export interface SwaAuthResponse {
  clientPrincipal: SwaUserDetails | null
}

export interface CurrentUser {
  userId: string
  email: string
  displayName: string
  initials: string
}
