// ── Enums ──

export type UserRole = 'Resource' | 'Manager' | 'Admin';

export type ResourceType = 'FTE' | 'CNTR';

export type TimeEntryStatus = 'Draft' | 'Submitted' | 'Approved';

export type TaskCategory =
  | 'Project'
  | 'PTO'
  | 'INC'
  | 'SR'
  | 'ME'
  | 'AuditSOX'
  | 'TrainingConference'
  | 'AIAutomation'
  | 'BusinessVerticalResearch'
  | 'Other';

export type EmailType = 'Reminder' | 'ManagerNotification';

// ── Entity Interfaces ──

export interface User {
  id: number;
  entraObjectId: string;
  email: string;
  displayName: string;
  resourceType: ResourceType;
  role: UserRole;
  managerId: number | null;
  managerName: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Project {
  id: number;
  name: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface TaskItem {
  id: number;
  name: string;
  projectId: number | null;
  category: TaskCategory;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface TimeEntry {
  id: number;
  userId: number;
  weekStartDate: string;
  status: TimeEntryStatus;
  totalHours: number;
  lines: TimeEntryLine[];
  createdAt: string;
  updatedAt: string;
}

export interface TimeEntryLine {
  id: number;
  taskItemId: number;
  taskItemName?: string;
  projectName?: string | null;
  category?: string;
  monday: number;
  tuesday: number;
  wednesday: number;
  thursday: number;
  friday: number;
  lineTotal?: number;
  notes: string | null;
}

// ── Request DTOs ──

export interface TimeEntryLineRequest {
  id?: number;
  taskItemId: number;
  monday: number;
  tuesday: number;
  wednesday: number;
  thursday: number;
  friday: number;
  notes: string | null;
}

export interface TimeEntryRequest {
  weekStartDate: string;
  lines: TimeEntryLineRequest[];
}

// ── Auth Response ──

export interface AuthMeResponse {
  id: number;
  email: string;
  displayName: string;
  resourceType: ResourceType;
  role: UserRole;
  managerId: number | null;
  managerName: string | null;
}

// ── Dashboard Response Types ──

export interface HoursBreakdown {
  name: string;
  hours: number;
  percentage: number;
}

export interface MonthlyTrend {
  weekStartDate: string;
  totalHours: number;
  status: string;
}

export interface PersonalDashboardResponse {
  currentWeekHours: number;
  standardHours: number;
  isOverThreshold: boolean;
  status: string;
  weekStartDate: string;
  breakdownByProject: HoursBreakdown[];
  breakdownByCategory: HoursBreakdown[];
  monthlyTrend: MonthlyTrend[];
}

export interface TeamMember {
  userId: number;
  displayName: string;
  resourceType: ResourceType;
  totalHours: number;
  status: TimeEntryStatus | 'None';
  isOverThreshold: boolean;
  hasSubmitted: boolean;
}

export interface TeamDashboardResponse {
  weekStartDate: string;
  totalMembers: number;
  submittedCount: number;
  missingCount: number;
  approvedCount: number;
  members: TeamMember[];
}

// ── Report Response Types ──

export interface ReportByResource {
  userId: number;
  displayName: string;
  resourceType: ResourceType;
  totalHours: number;
  weeklyHours: { weekStartDate: string; hours: number }[];
}

export interface ReportByProject {
  projectId: number;
  projectName: string;
  totalHours: number;
  weeklyHours: { weekStartDate: string; hours: number }[];
}

export interface UtilizationReport {
  userId: number;
  displayName: string;
  resourceType: ResourceType;
  totalHours: number;
  targetHours: number;
  utilizationPercent: number;
}

export interface ReportFilters {
  startDate?: string;
  endDate?: string;
  resourceId?: number;
  projectId?: number;
  taskId?: number;
  weekNumber?: number;
  resourceType?: ResourceType;
  role?: UserRole;
  managerId?: number;
}

// ── Settings ──

export interface SystemSetting {
  id: number;
  key: string;
  value: string;
  updatedAt: string;
}

export interface SystemSettings {
  standardWorkWeekHours: number;
  overThresholdHours: number;
  dataRetentionMonths: number;
}

export interface EmailSettings {
  reminderEnabled: boolean;
  reminderSchedule: string;
  reminderDayOfWeek: string;
  reminderTime: string;
  resourceEmailTemplate: string;
  managerEmailTemplate: string;
}

export interface EmailLog {
  id: number;
  userId: number;
  weekStartDate: string;
  sentAt: string;
  emailType: EmailType;
  success: boolean;
}

export interface UserTaskPreference {
  id: number;
  userId: number;
  projectId: number | null;
  taskId: number;
  usageCount: number;
  lastUsedAt: string;
}

// ── Grid & Filter Types ──

export interface FilterOption {
  value: string;
  label: string;
}

export interface FilterConfig {
  key: string;
  label: string;
  type: 'select' | 'multiSelect' | 'dateRange' | 'text';
  options?: FilterOption[];
}

export interface ColumnDef<T = Record<string, unknown>> {
  key: string;
  label: string;
  width?: string | number;
  sortable?: boolean;
  render?: (value: unknown, row: T) => React.ReactNode;
}

export type SortDirection = 'asc' | 'desc';

// ── AD Sync Result ──

export interface SyncResult {
  created: number;
  updated: number;
  deactivated: number;
  total: number;
  errors: string[];
  syncedAt: string;
}

export type ExportFormat = 'csv' | 'xlsx' | 'pdf';

// ── API Error ──

export interface ApiError {
  status: number;
  title: string;
  detail: string;
  errors?: Record<string, string[]>;
}
