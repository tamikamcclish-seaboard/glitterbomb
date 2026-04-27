import type { WorkItemStatus, WorkItemPriority, AgingBand, RiskFlag } from './Enums'

export interface StatusHistoryDto {
  id: string
  fromStatus: string | null
  toStatus: string
  transitionedAt: string
  transitionedByUserId: string
  holdReason: string | null
  holdContextSnapshot: string | null
}

export interface UpdateLogEntryDto {
  id: string
  workItemId: string
  entryType: string
  entryText: string
  authorUserId: string
  authorDisplayName: string
  createdAt: string
}

export interface WorkItemListDto {
  id: string
  title: string
  sourceOrigin: string | null
  status: WorkItemStatus
  priority: WorkItemPriority
  assigneeId: string | null
  assigneeName: string | null
  createdAt: string
  lastUpdateLoggedAt: string | null
  expectedUpdateCadenceDays: number | null
  totalLifecycleDays: number
  totalActiveTimeDays: number
  timeInCurrentStatusDays: number
  holdCycleCount: number
  daysSinceLastUpdate: number | null
  agingBand: AgingBand
  riskFlags: RiskFlag[]
  isDecay: boolean
  isOverdueOnHold: boolean
  closureNote: string | null
  dueDate: string | null
}

export interface WorkItemDetailDto extends WorkItemListDto {
  description: string | null
  delegatedAt: string | null
  statusHistories: StatusHistoryDto[]
  updateLog: UpdateLogEntryDto[]
}

export interface CreateWorkItemDto {
  title: string
  priority: WorkItemPriority
  sourceOrigin?: string
  description?: string
  assigneeName?: string
  expectedUpdateCadenceDays?: number
  dueDate?: string
}

export interface UpdateWorkItemDto {
  title?: string
  priority?: WorkItemPriority
  sourceOrigin?: string
  description?: string
  assigneeName?: string
  expectedUpdateCadenceDays?: number
  dueDate?: string
}

export interface TransitionDto {
  toStatus: WorkItemStatus
  holdReason?: string
}

export interface CreateUpdateDto {
  entryText: string
  toStatus?: WorkItemStatus
}

export interface NudgeDto {
  message?: string
}
