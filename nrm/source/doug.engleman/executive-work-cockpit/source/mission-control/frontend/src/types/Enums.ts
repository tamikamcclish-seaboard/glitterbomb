// Status values — must match backend StateMachine.cs AllowedTransitions keys
export const WorkItemStatus = {
  New:       'New',
  Active:    'Active',
  Delegated: 'Delegated',
  Blocked:   'Blocked',
  OnHold:    'On Hold',
  Waiting:   'Waiting',
  Completed: 'Completed',
  Cancelled: 'Cancelled',
} as const
export type WorkItemStatus = typeof WorkItemStatus[keyof typeof WorkItemStatus]

export const WorkItemPriority = {
  High:   'High',
  Medium: 'Medium',
  Low:    'Low',
} as const
export type WorkItemPriority = typeof WorkItemPriority[keyof typeof WorkItemPriority]

export const EntryType = {
  UserUpdate:  'UserUpdate',
  StatusChange: 'StatusChange',
  HoldResumed: 'HoldResumed',
  Nudge:       'Nudge',
  Created:     'Created',
  FieldEdit:   'FieldEdit',
} as const
export type EntryType = typeof EntryType[keyof typeof EntryType]

export const AgingBand = {
  Green:  'Green',
  Yellow: 'Yellow',
  Orange: 'Orange',
  Red:    'Red',
} as const
export type AgingBand = typeof AgingBand[keyof typeof AgingBand]

export const RiskFlag = {
  DecayDelegation: 'DecayDelegation',
  OverdueOnHold:   'OverdueOnHold',
  Blocked:         'Blocked',
} as const
export type RiskFlag = typeof RiskFlag[keyof typeof RiskFlag]

// Mirror of backend AllowedTransitions — used by StatusDropdown without API call
export const ALLOWED_TRANSITIONS: Record<WorkItemStatus, WorkItemStatus[]> = {
  'New':       ['Active', 'Completed', 'Cancelled'],
  'Active':    ['Delegated', 'Blocked', 'On Hold', 'Waiting', 'Completed', 'Cancelled'],
  'Delegated': ['Active',   'Blocked', 'On Hold', 'Waiting', 'Completed', 'Cancelled'],
  'Blocked':   ['Active',   'On Hold', 'Waiting', 'Completed', 'Cancelled'],
  'On Hold':   ['Active',   'Delegated', 'Blocked', 'Waiting', 'Cancelled'],
  'Waiting':   ['Active',   'Delegated', 'Blocked', 'On Hold', 'Completed', 'Cancelled'],
  'Completed': [],
  'Cancelled': [],
}

export const CLOCK_RUNNING_STATUSES: WorkItemStatus[] = ['Active', 'Delegated', 'Blocked']
