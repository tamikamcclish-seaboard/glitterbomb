// Admin — Model Settings page (Journey 2) [Task 48]
import { useState, useEffect, useCallback } from 'react'
import { adminService } from '../../../services'
import type { ModelSettings } from '../../../types/admin'
import { parseCron } from '../../../utils/cronParser'
import styles from './ModelSettings.module.css'

export default function ModelSettingsPage() {
  const [settings, setSettings] = useState<ModelSettings | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [toast, setToast] = useState(false)

  useEffect(() => {
    adminService.getModelSettings().then(s => {
      setSettings(s)
      setLoading(false)
    })
  }, [])

  const set = useCallback(<K extends keyof ModelSettings>(key: K, value: ModelSettings[K]) => {
    setSettings(prev => (prev ? { ...prev, [key]: value } : prev))
  }, [])

  async function handleSave() {
    if (!settings) return
    setSaving(true)
    try {
      await adminService.saveModelSettings(settings)
      setToast(true)
      setTimeout(() => setToast(false), 3000)
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <div className={styles.page}><span className={styles.spinner} aria-label="Loading" /></div>
  if (!settings) return null

  const cronHint = parseCron(settings.scheduleExpression)
  const adjustPct = Math.round(settings.marketAdjustmentFactor * 100)

  return (
    <div className={styles.page}>
      <h1 className={styles.pageTitle}>Model Settings</h1>

      {/* ── Main settings card ── */}
      <div className={styles.card}>
        <h2 className={styles.cardTitle}>Settings</h2>

        {/* Section 1 — Lane Data */}
        <div className={styles.section}>
          <p className={styles.sectionLabel}>Lane Data</p>
          <div className={styles.fieldGrid}>
            <div className={styles.field}>
              <label className={styles.label} htmlFor="laneDataWindow">Lane Data Window (months)</label>
              <input
                id="laneDataWindow"
                type="number"
                className={styles.input}
                min={1}
                max={60}
                value={settings.laneDataWindowMonths}
                onChange={e => set('laneDataWindowMonths', Number(e.target.value))}
              />
            </div>
            <div className={styles.field}>
              <label className={styles.label} htmlFor="minLoadCount">Minimum Load Count</label>
              <input
                id="minLoadCount"
                type="number"
                className={styles.input}
                min={1}
                max={20}
                value={settings.minimumLoadCount}
                onChange={e => set('minimumLoadCount', Number(e.target.value))}
              />
            </div>
            <div className={styles.field}>
              <label className={styles.label} htmlFor="minWeight">Minimum Weight (lbs)</label>
              <input
                id="minWeight"
                type="number"
                className={styles.input}
                min={0}
                value={settings.minWeightLbs}
                onChange={e => set('minWeightLbs', Number(e.target.value))}
              />
            </div>
            <div className={styles.field}>
              <label className={styles.label} htmlFor="laneStdDev">Lane History σ Limit</label>
              <input
                id="laneStdDev"
                type="number"
                className={styles.input}
                step={0.1}
                value={settings.stdDevLimitLaneHistory}
                onChange={e => set('stdDevLimitLaneHistory', Number(e.target.value))}
              />
            </div>
          </div>
        </div>

        {/* Section 2 — Market Adjustment */}
        <div className={styles.section}>
          <p className={styles.sectionLabel}>Market Adjustment</p>
          <div className={styles.fieldGrid}>
            <div className={styles.field}>
              <label className={styles.label} htmlFor="marketAdj">Market Adjustment Factor (%)</label>
              <input
                id="marketAdj"
                type="number"
                className={styles.input}
                min={-50}
                max={50}
                value={adjustPct}
                onChange={e => set('marketAdjustmentFactor', Number(e.target.value) / 100)}
              />
            </div>
          </div>
        </div>

        {/* Section 3 — Customer History */}
        <div className={styles.section}>
          <p className={styles.sectionLabel}>Customer History</p>
          <div className={styles.fieldGrid}>
            <div className={styles.field}>
              <label className={styles.label} htmlFor="custWindow">Customer Data Window (months)</label>
              <input
                id="custWindow"
                type="number"
                className={styles.input}
                value={settings.customerDataWindowMonths}
                onChange={e => set('customerDataWindowMonths', Number(e.target.value))}
              />
            </div>
            <div className={styles.field}>
              <label className={styles.label} htmlFor="custStdDev">Customer History σ Limit</label>
              <input
                id="custStdDev"
                type="number"
                className={styles.input}
                step={0.1}
                value={settings.stdDevLimitCustomerHistory}
                onChange={e => set('stdDevLimitCustomerHistory', Number(e.target.value))}
              />
            </div>
          </div>
        </div>

        {/* Section 4 — Model Configuration */}
        <div className={styles.section}>
          <p className={styles.sectionLabel}>Model Configuration</p>
          <div className={styles.fieldGrid}>
            <div className={styles.field}>
              <label className={styles.label} htmlFor="fullTlMin">Full TL Min Weight (lbs)</label>
              <input
                id="fullTlMin"
                type="number"
                className={styles.input}
                value={settings.fullTlWeightMinLbs}
                onChange={e => set('fullTlWeightMinLbs', Number(e.target.value))}
              />
            </div>
            <div className={styles.field}>
              <label className={styles.label} htmlFor="dieselThreshold">Diesel Surcharge RPM Threshold ($/gal)</label>
              <input
                id="dieselThreshold"
                type="number"
                className={styles.input}
                step={0.01}
                value={settings.dieselSurchargeRpmThreshold}
                onChange={e => set('dieselSurchargeRpmThreshold', Number(e.target.value))}
              />
            </div>
            <div className={styles.field}>
              <label className={styles.label} htmlFor="fscRate">FSC Rate ($/mile)</label>
              <input
                id="fscRate"
                type="number"
                className={styles.input}
                step={0.01}
                value={settings.fscRatePerMile}
                onChange={e => set('fscRatePerMile', Number(e.target.value))}
              />
            </div>
          </div>
        </div>

        <div className={styles.actions}>
          <button
            className={styles.btnPrimary}
            onClick={handleSave}
            disabled={saving}
            aria-busy={saving}
          >
            {saving ? 'Saving…' : 'Save Settings'}
          </button>
          {toast && <span className={styles.toast} role="status">Settings saved.</span>}
        </div>
      </div>

      {/* ── Schedule card ── */}
      <div className={styles.card}>
        <h2 className={styles.cardTitle}>Schedule</h2>

        <div className={styles.toggleRow}>
          <input
            id="autoRun"
            type="checkbox"
            className={styles.toggle}
            checked={settings.autoRunEnabled}
            onChange={e => set('autoRunEnabled', e.target.checked)}
            role="switch"
            aria-checked={settings.autoRunEnabled}
          />
          <label className={styles.toggleLabel} htmlFor="autoRun">Auto-Run Enabled</label>
        </div>

        <div className={styles.field}>
          <label className={styles.label} htmlFor="cronExpr">Schedule Expression</label>
          <div className={styles.cronRow}>
            <input
              id="cronExpr"
              type="text"
              className={styles.input}
              value={settings.scheduleExpression}
              onChange={e => set('scheduleExpression', e.target.value)}
              placeholder="0 2 * * 1"
            />
            {cronHint && <span className={styles.cronHint}>{cronHint}</span>}
          </div>
        </div>
      </div>
    </div>
  )
}

