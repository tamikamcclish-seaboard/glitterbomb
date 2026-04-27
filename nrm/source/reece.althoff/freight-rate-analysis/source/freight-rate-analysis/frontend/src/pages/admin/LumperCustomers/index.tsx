// Admin — Lumper Customer Management page (Journey 5) [Task 60]
import { useState, useEffect } from 'react'
import { lumperService } from '../../../services'
import type { LumperCustomer } from '../../../types/admin'
import styles from './LumperManagement.module.css'

type Level = 'ShipTo' | 'Parent'

export default function LumperManagementPage() {
  const [lumpers, setLumpers] = useState<LumperCustomer[]>([])
  const [loading, setLoading] = useState(true)
  const [expanded, setExpanded] = useState<Set<string>>(new Set())

  // Add form state
  const [custNum, setCustNum] = useState('')
  const [level, setLevel] = useState<Level>('ShipTo')
  const [coverageWarn, setCoverageWarn] = useState<string | null>(null)
  const [addError, setAddError] = useState<string | null>(null)
  const [adding, setAdding] = useState(false)

  useEffect(() => {
    loadLumpers()
  }, [])

  async function loadLumpers() {
    const list = await lumperService.getLumperCustomers()
    setLumpers(list)
    setLoading(false)
  }

  async function handleRemove(customerNumber: string) {
    try {
      await lumperService.removeLumperCustomer(customerNumber)
      await loadLumpers()
    } catch {
      // ignore for now
    }
  }

  function toggleExpand(customerNumber: string) {
    setExpanded(prev => {
      const next = new Set(prev)
      if (next.has(customerNumber)) next.delete(customerNumber)
      else next.add(customerNumber)
      return next
    })
  }

  async function handleCheckCoverageOnBlur() {
    setCoverageWarn(null)
    const trimmed = custNum.trim()
    if (!trimmed) return

    const list = await lumperService.getLumperCustomers()

    // Check if already directly on the list (any level)
    const alreadyInList = list.some(c => c.customerNumber === trimmed)
    if (alreadyInList) {
      setCoverageWarn(`Customer ${trimmed} is already on the lumper list.`)
      return
    }

    // Only check parent coverage for ShipTo level
    if (level !== 'ShipTo') return

    const covered = list.some(
      c =>
        c.level === 'Parent' &&
        c.childShipTos?.some(child => child.customerNumber === trimmed),
    )
    if (covered) {
      const parent = list.find(
        c =>
          c.level === 'Parent' &&
          c.childShipTos?.some(child => child.customerNumber === trimmed),
      )
      setCoverageWarn(
        `Parent ${parent?.customerNumber ?? ''} is already on the list. This ship-to is already covered.`,
      )
    }
  }

  async function handleAdd() {
    if (!custNum.trim() || coverageWarn) return
    setAdding(true)
    setAddError(null)
    try {
      await lumperService.addLumperCustomer(custNum.trim(), level)
      await loadLumpers()
      setCustNum('')
      setCoverageWarn(null)
    } catch (e) {
      setAddError(e instanceof Error ? e.message : 'Failed to add customer.')
    } finally {
      setAdding(false)
    }
  }

  if (loading) return <div className={styles.page}><span className={styles.spinner} aria-label="Loading" /></div>

  return (
    <div className={styles.page}>
      <h1 className={styles.pageTitle}>Lumper Customer Management</h1>

      <div className={styles.layout}>
        {/* ── Left: current lumper list ── */}
        <div className={styles.card}>
          <h2 className={styles.cardTitle}>Lumper Customers</h2>
          {lumpers.length === 0 ? (
            <p className={styles.emptyList}>No lumper customers configured.</p>
          ) : (
            <ul className={styles.list}>
              {[...lumpers].sort((a, b) => {
                if (a.level === 'Parent' && b.level !== 'Parent') return -1
                if (a.level !== 'Parent' && b.level === 'Parent') return 1
                return 0
              }).map(c => {
                if (c.level === 'Parent') {
                  const isOpen = expanded.has(c.customerNumber)
                  return (
                    <li key={c.customerNumber}>
                      <div
                        className={styles.parentRow}
                        onClick={() => toggleExpand(c.customerNumber)}
                        role="button"
                        aria-expanded={isOpen}
                        tabIndex={0}
                        onKeyDown={e => e.key === 'Enter' && toggleExpand(c.customerNumber)}
                        aria-label={`${c.customerName} — toggle child ship-tos`}
                      >
                        <span className={styles.expandIcon}>{isOpen ? '▾' : '▸'}</span>
                        <span className={styles.custNumber}>{c.customerNumber}</span>
                        <span className={styles.custName}>{c.customerName}</span>
                        <span className={`${styles.levelBadge} ${styles.levelParent}`}>Parent</span>
                        <button
                          className={styles.btnRemove}
                          onClick={e => { e.stopPropagation(); handleRemove(c.customerNumber) }}
                          aria-label={`Remove ${c.customerName}`}
                        >
                          Remove
                        </button>
                      </div>
                      {isOpen && c.childShipTos && c.childShipTos.length > 0 && (
                        <ul className={styles.childGroup} role="list">
                          {c.childShipTos.map(child => (
                            <li key={child.customerNumber} className={styles.childRow}>
                              <span className={styles.custNumber}>{child.customerNumber}</span>
                              <span className={styles.custName}>{child.customerName}</span>
                              <span className={`${styles.levelBadge} ${styles.levelShipTo}`}>
                                Ship-To (covered)
                              </span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </li>
                  )
                }

                // Standalone ShipTo (no parentCustomerNumber or parent not on list)
                return (
                  <li key={c.customerNumber} className={styles.standaloneRow}>
                    <span className={styles.custNumber}>{c.customerNumber}</span>
                    <span className={styles.custName}>{c.customerName}</span>
                    <span className={`${styles.levelBadge} ${styles.levelShipTo}`}>Ship-To</span>
                    <button
                      className={styles.btnRemove}
                      onClick={() => handleRemove(c.customerNumber)}
                      aria-label={`Remove ${c.customerName}`}
                    >
                      Remove
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
        </div>

        {/* ── Right: add form ── */}
        <div className={styles.card}>
          <h2 className={styles.cardTitle}>Add Lumper Customer</h2>

          {addError && <div className={styles.error} role="alert">{addError}</div>}

          <div className={styles.field}>
            <label className={styles.label} htmlFor="custNumInput">Customer Number</label>
            <input
              id="custNumInput"
              type="text"
              className={styles.input}
              value={custNum}
              onChange={e => { setCustNum(e.target.value); setCoverageWarn(null) }}
              onBlur={handleCheckCoverageOnBlur}
              placeholder="e.g. 10009-A"
            />
          </div>

          <div className={styles.field}>
            <span className={styles.label}>Level</span>
            <div className={styles.radioGroup}>
              <label className={styles.radioLabel}>
                <input
                  type="radio"
                  name="level"
                  value="ShipTo"
                  checked={level === 'ShipTo'}
                  onChange={() => { setLevel('ShipTo'); setCoverageWarn(null) }}
                />
                Ship-To
              </label>
              <label className={styles.radioLabel}>
                <input
                  type="radio"
                  name="level"
                  value="Parent"
                  checked={level === 'Parent'}
                  onChange={() => { setLevel('Parent'); setCoverageWarn(null) }}
                />
                Parent
              </label>
            </div>
          </div>

          {coverageWarn && (
            <div className={styles.coverageWarn} role="alert">{coverageWarn}</div>
          )}

          <button
            className={styles.btnPrimary}
            onClick={handleAdd}
            disabled={adding || !custNum.trim() || !!coverageWarn}
          >
            {adding ? 'Adding…' : 'Add Lumper Customer'}
          </button>
        </div>
      </div>
    </div>
  )
}

