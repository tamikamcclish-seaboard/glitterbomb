export interface PagedResult<T> {
  items: T[];
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface Employee {
  id: number;
  adpEmployeeId: string;
  fileNumber: string;
  firstName: string;
  lastName: string;
  fullName: string;
  email: string | null;
  hasCompanyEmail: boolean;
  costCenter: string;
  payGroup: string;
  isActive: boolean;
  hireDate: string;
  birthDate: string;
  managerName: string | null;
  lastSyncedAt: string | null;
}

export interface EmployeeDetail extends Employee {
  managerId: number | null;
  entraObjectId: string | null;
  createdAt: string;
  updatedAt: string;
  recognitionEventCount: number;
  rewardTransactionCount: number;
}

export interface SyncStatus {
  status: string;
  lastSyncTime: string | null;
  recordsProcessed: number | null;
  errorMessage: string | null;
}

export interface SyncResult {
  status: string;
  recordsProcessed: number;
  recordsCreated: number;
  recordsUpdated: number;
  recordsSkipped: number;
  errorMessage: string | null;
  startedAt: string;
  completedAt: string;
}

export interface RecognitionEvent {
  id: number;
  employeeId: number;
  employeeName: string;
  eventType: string;
  eventDate: string;
  yearsOfService: number | null;
  deliveryMethod: string;
  deliveryStatus: string;
  managerNotified: boolean;
  hasMonetaryReward: boolean;
  rewardAmount: number | null;
  createdAt: string;
  processedAt: string | null;
}

export interface RecognitionEventDetail extends RecognitionEvent {
  employeeCostCenter: string;
  managerNotifiedAt: string | null;
  rewardTransactionId: number | null;
  physicalCardId: number | null;
}

export interface RecognitionRunResult {
  birthdaysDetected: number;
  serviceAnniversariesDetected: number;
  milestoneAnniversariesDetected: number;
  firstDaysDetected: number;
  emailsSent: number;
  cardsQueued: number;
  rewardsCreated: number;
  totalEvents: number;
  errorMessage: string | null;
}

export interface RewardClaim {
  id: number;
  employeeName: string;
  eventType: string;
  eventDate: string;
  yearsOfService: number | null;
  monetaryAmount: number;
  status: string;
  tokenExpiresAt: string;
}

export interface RewardTransaction {
  id: number;
  employeeId: number;
  employeeName: string;
  adpEmployeeId: string;
  fileNumber: string;
  monetaryAmount: number;
  giftType: string | null;
  giftDetails: string | null;
  costCenter: string;
  payGroup: string;
  status: string;
  dateGiftReceived: string | null;
  selectedAt: string | null;
  createdAt: string;
}

export interface RewardSchedule {
  id: number;
  milestoneYear: number;
  rewardAmount: number;
  isActive: boolean;
}

export interface PayrollExportItem {
  id: number;
  targetSystem: string;
  exportMethod: string;
  status: string;
  transactionCount: number;
  totalAmount: number;
  startedAt: string | null;
  completedAt: string | null;
  errorMessage: string | null;
}

export interface PayrollExportDetail extends PayrollExportItem {
  filePath: string | null;
  lines: PayrollExportLine[];
}

export interface PayrollExportLine {
  id: number;
  rewardTransactionId: number;
  employeeName: string;
  adpEmployeeId: string;
  fileNumber: string;
  amount: number;
  costCenter: string;
  payGroup: string;
  status: string;
  errorMessage: string | null;
}

export interface CardQueueItem {
  id: number;
  recognitionEventId: number;
  employeeId: number;
  employeeName: string;
  eventType: string;
  eventDate: string;
  cardStatus: string;
  queuedAt: string;
  generatedAt: string | null;
  printedAt: string | null;
  distributedAt: string | null;
}

export interface Budget {
  id: number;
  costCenter: string;
  fiscalYear: number;
  annualBudget: number;
  spentToDate: number;
  remainingBudget: number;
  utilizationPercent: number;
  isActive: boolean;
}

export interface BudgetDetail extends Budget {
  recentTransactions: BudgetTransactionItem[];
}

export interface BudgetTransactionItem {
  id: number;
  employeeName: string;
  amount: number;
  giftType: string;
  date: string;
}

export interface BudgetSummary {
  totalBudget: number;
  totalSpent: number;
  totalRemaining: number;
  overallUtilization: number;
  budgets: Budget[];
}

export interface RecognitionRule {
  id: number;
  eventType: string;
  isEnabled: boolean;
  emailTemplateSubject: string;
  emailTemplateBody: string;
  cardTemplateMessage: string;
  managerNotifyDaysBefore: number;
}

export interface SystemSetting {
  id: number;
  key: string;
  value: string;
  description: string;
}

export interface IntegrationStatus {
  adpSync: IntegrationSystemStatus;
  emailDelivery: IntegrationSystemStatus;
  payrollExport: IntegrationSystemStatus;
  managerNotifications: IntegrationSystemStatus;
}

export interface IntegrationSystemStatus {
  status: string;
  lastRunTime: string | null;
  recordsProcessed: number | null;
  errorCountLast24H: number;
  lastError: string | null;
}

export interface OperationalReport {
  upcomingEventsCount: number;
  eventsByType: { eventType: string; count: number }[];
  rewardSelections: { giftType: string; count: number; totalAmount: number }[];
  integrationStatus: IntegrationStatus;
}

export interface FinancialReport {
  budgetUtilization: { costCenter: string; budget: number; spent: number; utilization: number }[];
  spendingTrend: { month: string; amount: number; count: number }[];
  avgRewardByMilestone: { year: number; avgAmount: number; count: number }[];
}

export interface Metrics {
  eventsPerMonth: number;
  selectionBreakdown: { giftType: string; count: number; totalAmount: number }[];
  budgetUtilizationPercent: number;
  costPerEvent: number;
  claimRatePercent: number;
}
