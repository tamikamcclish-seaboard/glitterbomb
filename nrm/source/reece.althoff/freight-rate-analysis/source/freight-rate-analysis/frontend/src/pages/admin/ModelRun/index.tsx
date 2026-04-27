// Admin — Model Run page (Journey 3) [Task 52]
import { useState, useEffect } from 'react'
import { adminService } from '../../../services'
import type { ModelRunRecord, ScheduleConfig } from '../../../types/admin'
import { parseCron } from '../../../utils/cronParser'
import styles from './ModelRun.module.css'

function formatRunDate(iso: string): string {
  const d = new Date(iso)
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) +
    ' ' +
    d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true })
}

function formatDuration(seconds: number, status: ModelRunRecord['status']): string {
  if (status !== 'Complete') return '—'
  if (seconds < 60) return `${seconds}s`
  const m = Math.floor(seconds / 60)
  const s = seconds % 60
  return `${m}m ${s}s`
}

function StatusBadge({ status }: { status: ModelRunRecord['status'] }) {
  const cls = {
    Complete: styles.badgeComplete,
    Running: styles.badgeRunning,
    Queued: styles.badgeQueued,
    Failed: styles.badgeFailed,
  }[status]
  return <span className={`${styles.badge} ${cls}`}>{status}</span>
}

export default function ModelRunPage() {
  const [runs, setRuns] = useState<ModelRunRecord[]>([])
  const [schedule, setSchedule] = useState<ScheduleConfig | null>(null)
  const [loading, setLoading] = useState(true)
  const [triggering, setTriggering] = useState(false)
  const [schedSaving, setSchedSaving] = useState(false)
  const [schedToast, setSchedToast] = useState(false)
  const [runProgress, setRunProgress] = useState(0)
  const [runElapsed, setRunElapsed] = useState(0)

  useEffect(() => {
    Promise.all([adminService.getModelRuns(), adminService.getSchedule()]).then(([r, s]) => {
      setRuns(r.slice().reverse())
      setSchedule(s)
      setLoading(false)
    })
  }, [])

  async function handleRunNow() {
    setTriggering(true)
    setRunProgress(0)
    setRunElapsed(0)

    const TOTAL_TICKS = 30
    let tick = 0

    const interval = setInterval(() => {
      tick += 1
      setRunElapsed(tick)
      setRunProgress(Math.round((tick / TOTAL_TICKS) * 100))

      if (tick >= TOTAL_TICKS) {
        clearInterval(interval)
      }
    }, 100)

    // Fire-and-forget the real service call; wait for it plus the timer
    try {
      await Promise.all([
        adminService.triggerModelRun(),
        new Promise<void>(resolve => setTimeout(resolve, 3000)),
      ])
      const updated = await adminService.getModelRuns()
      setRuns(updated.slice().reverse())
    } finally {
      setRunProgress(100)
      setTriggering(false)
    }
  }

  async function handleSaveSchedule() {
    if (!schedule) return
    setSchedSaving(true)
    try {
      await adminService.saveSchedule(schedule)
      setSchedToast(true)
      setTimeout(() => setSchedToast(false), 3000)
    } finally {
      setSchedSaving(false)
    }
  }

  if (loading) return (
    <div className={styles.page}>
      <span className={styles.spinnerPage} aria-label="Loading" />
    </div>
  )

  const mostRecent = runs[0]
  const cronHint = schedule ? parseCron(schedule.scheduleExpression) : ''

  return (
    <div className={styles.page}>
      <h1 className={styles.pageTitle}>Model Run</h1>

      {/* ── Run History ── */}
      <div className={styles.card}>
        <h2 className={styles.cardTitle}>Run History</h2>
        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Run Date / Time</th>
                <th>Triggered By</th>
                <th>Status</th>
                <th>Duration</th>
                <th>Customer Count</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {runs.map(run => (
                <tr key={run.runId}>
                  <td>{formatRunDate(run.runDate)}</td>
                  <td>{run.triggeredBy}</td>
                  <td><StatusBadge status={run.status} /></td>
                  <td>{formatDuration(run.durationSeconds, run.status)}</td>
                  <td>{run.customerCount > 0 ? run.customerCount : '—'}</td>
                  <td>
                    {run.status === 'Complete' && (
                      <button className={styles.btnSmall} onClick={() => alert(`Download token: ${run.downloadToken}`)}>
                        Download
                      </button>
                    )}
                  </td>
                </tr>
              ))}
              {runs.length === 0 && (
                <tr>
                  <td colSpan={6} style={{ textAlign: 'center', color: '#6b7280' }}>No runs yet.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ── Run Controls ── */}
      <div className={styles.card}>
        <h2 className={styles.cardTitle}>Run Controls</h2>
        <div className={styles.runControls}>
          <button
            className={styles.btnPrimary}
            onClick={handleRunNow}
            disabled={triggering}
            aria-busy={triggering}
          >
            {triggering && <span className={styles.spinner} role="presentation" />}
            {triggering ? 'Running…' : 'Run Model Now'}
          </button>

          {triggering && (
            <div className={styles.progressWrap} role="status" aria-label={`Model run progress: ${runProgress}%`}>
              <div className={styles.progressTrack}>
                <div
                  className={styles.progressFill}
                  style={{ width: `${runProgress}%` }}
                />
              </div>
              <span className={styles.progressLabel}>
                {(runElapsed / 10).toFixed(1)}s — {runProgress}%
              </span>
            </div>
          )}

          {!triggering && mostRecent && (
            <p className={styles.lastRunInfo}>
              Last run: <strong>{formatRunDate(mostRecent.runDate)}</strong>{' '}
              — <StatusBadge status={mostRecent.status} />
            </p>
          )}
        </div>
      </div>

      {/* ── Schedule ── */}
      {schedule && (
        <div className={styles.card}>
          <h2 className={styles.cardTitle}>Schedule</h2>

          <div className={styles.toggleRow}>
            <input
              id="autoRun"
              type="checkbox"
              className={styles.toggle}
              checked={schedule.autoRunEnabled}
              onChange={e => setSchedule(s => s ? { ...s, autoRunEnabled: e.target.checked } : s)}
              role="switch"
              aria-checked={schedule.autoRunEnabled}
            />
            <label className={styles.toggleLabel} htmlFor="autoRun">Auto-Run Enabled</label>
          </div>

          <div className={styles.field}>
            <label className={styles.label} htmlFor="cronExpr">Schedule Expression</label>
            <input
              id="cronExpr"
              type="text"
              className={styles.input}
              value={schedule.scheduleExpression}
              onChange={e => setSchedule(s => s ? { ...s, scheduleExpression: e.target.value } : s)}
              placeholder="0 2 * * 1"
            />
            {cronHint && <span className={styles.cronHint}>{cronHint}</span>}
          </div>

          <div className={styles.actions}>
            <button
              className={styles.btnPrimary}
              onClick={handleSaveSchedule}
              disabled={schedSaving}
              aria-busy={schedSaving}
            >
              {schedSaving ? 'Saving…' : 'Save Schedule'}
            </button>
            {schedToast && <span className={styles.toast} role="status">Schedule saved.</span>}
          </div>
        </div>
      )}
    </div>
  )
}

