// Admin — User Management page (Journey 4) [Task 56]
import { useState, useEffect, useRef } from 'react'
import { adminService } from '../../../services'
import { useCurrentUser } from '../../../auth/UserProvider'
import type { AppUser } from '../../../types/admin'
import styles from './UserManagement.module.css'

function getInitials(name: string): string {
  return name
    .split(' ')
    .slice(0, 2)
    .map(p => p[0] ?? '')
    .join('')
    .toUpperCase()
}

interface ConfirmDialog {
  userId: string
  displayName: string
}

export default function UserManagementPage() {
  const { user } = useCurrentUser()
  const [admins, setAdmins] = useState<AppUser[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [confirm, setConfirm] = useState<ConfirmDialog | null>(null)
  const [removing, setRemoving] = useState<string | null>(null)

  const [query, setQuery] = useState('')
  const [results, setResults] = useState<AppUser[]>([])
  const [searching, setSearching] = useState(false)
  const [adding, setAdding] = useState<string | null>(null)
  const searchTimeout = useRef<ReturnType<typeof setTimeout> | null>(null)

  const currentUserEmail = user?.userDetails ?? ''

  useEffect(() => {
    loadAdmins()
  }, [])

  async function loadAdmins() {
    try {
      const all = await adminService.getUsers()
      setAdmins(all.filter(u => u.isAdmin))
    } finally {
      setLoading(false)
    }
  }

  function handleQueryChange(q: string) {
    setQuery(q)
    if (searchTimeout.current) clearTimeout(searchTimeout.current)
    if (!q.trim()) {
      setResults([])
      return
    }
    setSearching(true)
    searchTimeout.current = setTimeout(async () => {
      try {
        const found = await adminService.searchUsers(q)
        setResults(found.slice(0, 5))
      } finally {
        setSearching(false)
      }
    }, 250)
  }

  async function handleAdd(userId: string) {
    setAdding(userId)
    setError(null)
    try {
      await adminService.addUser(userId)
      await loadAdmins()
      setResults(prev => prev.filter(r => r.userId !== userId))
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to add user.')
    } finally {
      setAdding(null)
    }
  }

  async function handleRemoveConfirmed() {
    if (!confirm) return
    setRemoving(confirm.userId)
    setError(null)
    try {
      await adminService.removeUser(confirm.userId)
      setAdmins(prev => prev.filter(u => u.userId !== confirm.userId))
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to remove user.')
    } finally {
      setRemoving(null)
      setConfirm(null)
    }
  }

  const adminCount = admins.length
  const onlyOneAdmin = adminCount <= 1
  const adminIdSet = new Set(admins.map(u => u.userId))

  if (loading) return <div className={styles.page}><span className={styles.spinner} aria-label="Loading" /></div>

  return (
    <div className={styles.page}>
      <h1 className={styles.pageTitle}>User Management</h1>

      {error && <div className={styles.error} role="alert">{error}</div>}

      {/* ── Current admin users ── */}
      <div className={styles.card}>
        <h2 className={styles.cardTitle}>Admin Users</h2>
        <table className={styles.table}>
          <thead>
            <tr>
              <th>Display Name</th>
              <th>Email</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {admins.map(admin => {
              const isSelf = admin.email === currentUserEmail
              const removeDisabled = isSelf || onlyOneAdmin || removing === admin.userId
              const title = onlyOneAdmin
                ? 'At least one admin required.'
                : isSelf
                  ? 'Cannot remove yourself.'
                  : undefined
              return (
                <tr key={admin.userId}>
                  <td>
                    {admin.displayName}
                    {isSelf && <span className={styles.selfTag}>You</span>}
                  </td>
                  <td>{admin.email}</td>
                  <td>
                    {!isSelf && (
                      <button
                        className={styles.btnDanger}
                        disabled={removeDisabled}
                        title={title}
                        onClick={() => setConfirm({ userId: admin.userId, displayName: admin.displayName })}
                      >
                        Remove
                      </button>
                    )}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      {/* ── Add User ── */}
      <div className={styles.card}>
        <h2 className={styles.cardTitle}>Add User</h2>
        <div className={styles.searchRow}>
          <input
            type="text"
            className={styles.searchInput}
            placeholder="Search by name or email"
            value={query}
            onChange={e => handleQueryChange(e.target.value)}
            aria-label="Search users"
          />
        </div>

        {query && !searching && results.length === 0 && (
          <p className={styles.noResults}>No users found matching "{query}"</p>
        )}

        <ul className={styles.resultsList}>
          {results.map(r => (
            <li key={r.userId} className={styles.resultItem}>
              <div className={styles.avatar} aria-hidden="true">{getInitials(r.displayName)}</div>
              <div className={styles.resultMeta}>
                <div className={styles.resultName}>{r.displayName}</div>
                <div className={styles.resultEmail}>{r.email}</div>
              </div>
              <button
                className={styles.btnAdd}
                disabled={adding === r.userId || adminIdSet.has(r.userId)}
                onClick={() => handleAdd(r.userId)}
                aria-label={`Add ${r.displayName}`}
              >
                {adding === r.userId ? 'Adding…' : 'Add'}
              </button>
            </li>
          ))}
        </ul>
      </div>

      {/* ── Confirm dialog ── */}
      {confirm && (
        <div className={styles.overlay} role="dialog" aria-modal="true" aria-labelledby="confirm-title">
          <div className={styles.dialog}>
            <h2 id="confirm-title" className={styles.dialogTitle}>Remove Admin</h2>
            <p className={styles.dialogText}>
              Remove <strong>{confirm.displayName}</strong> from the admin group?
            </p>
            <div className={styles.dialogActions}>
              <button className={styles.btnCancel} onClick={() => setConfirm(null)}>Cancel</button>
              <button className={styles.btnConfirm} onClick={handleRemoveConfirmed}>Confirm</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

