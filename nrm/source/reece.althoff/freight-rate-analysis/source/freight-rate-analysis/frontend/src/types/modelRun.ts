export type ModelRunStatus = 'Queued' | 'Running' | 'Complete' | 'Failed'

export interface ModelRun {
  runId: string
  triggeredBy: string        // user display name or "Scheduled"
  startedAt: string          // ISO datetime
  completedAt?: string       // ISO datetime
  status: ModelRunStatus
  durationSeconds?: number
}

export interface ScheduleConfig {
  cronExpression: string     // 5-field CRON
  autoRunEnabled: boolean
  timeZone: string           // always "America/Chicago"
  humanReadable: string      // derived display string
}

export interface ModelRunResult {
  customerNumber: string
  originLocationId: string
  rate: number               // $/CWT
}
