import { useState } from 'react'
import { Outlet, NavLink } from 'react-router-dom'
import { useCurrentUser } from '../../auth/UserProvider'
import styles from './AppShell.module.css'

function HamburgerIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
      <rect y="3" width="20" height="2" rx="1" />
      <rect y="9" width="20" height="2" rx="1" />
      <rect y="15" width="20" height="2" rx="1" />
    </svg>
  )
}

function getLinkClass({ isActive }: { isActive: boolean }) {
  return isActive ? `${styles.navLink} ${styles.navLinkActive}` : styles.navLink
}

export default function AppShell() {
  const { user, isAdmin } = useCurrentUser()
  const [sidebarOpen, setSidebarOpen] = useState(false)

  const displayName = user?.userDetails
    ? user.userDetails
        .split('@')[0]
        .replace(/\./g, ' ')
        .split(' ')
        .map((w: string) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
        .join(' ')
    : ''

  function closeSidebar() {
    setSidebarOpen(false)
  }

  return (
    <div className={styles.root}>
      <header className={styles.header}>
        <button
          className={styles.hamburger}
          onClick={() => setSidebarOpen(o => !o)}
          aria-label={sidebarOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={sidebarOpen}
          aria-controls="app-sidebar"
        >
          <HamburgerIcon />
        </button>
        <span className={styles.headerTitle}>Freight Rate Analysis</span>
        {displayName && (
          <span className={styles.headerUser} aria-label={`Signed in as ${displayName}`}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M12 12c2.7 0 4.8-2.1 4.8-4.8S14.7 2.4 12 2.4 7.2 4.5 7.2 7.2 9.3 12 12 12zm0 2.4c-3.2 0-9.6 1.6-9.6 4.8v2.4h19.2v-2.4c0-3.2-6.4-4.8-9.6-4.8z"/>
            </svg>
            {displayName}
          </span>
        )}
      </header>

      <div
        className={sidebarOpen ? `${styles.overlay} ${styles.overlayVisible}` : styles.overlay}
        onClick={closeSidebar}
        aria-hidden="true"
      />

      <div className={styles.body}>
        <nav
          id="app-sidebar"
          className={sidebarOpen ? `${styles.sidebar} ${styles.sidebarOpen}` : styles.sidebar}
          aria-label="Main navigation"
        >
          <ul className={styles.nav} role="list">
            <li>
              <NavLink to="/" end className={getLinkClass} onClick={closeSidebar}>
                <svg className={styles.navIcon} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z"/>
                </svg>
                Home
              </NavLink>
            </li>
            <li>
              <NavLink to="/rate-lookup" className={getLinkClass} onClick={closeSidebar}>
                <svg className={styles.navIcon} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M15.5 14h-.79l-.28-.27A6.471 6.471 0 0 0 16 9.5 6.5 6.5 0 1 0 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z"/>
                </svg>
                Ad-Hoc Rate Lookup
              </NavLink>
            </li>
            <li aria-disabled="true">
              <div className={styles.navLinkLocked} title="Planned for a future release">
                <svg className={styles.navIcon} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M18 8h-1V6c0-2.76-2.24-5-5-5S7 3.24 7 6v2H6c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V10c0-1.1-.9-2-2-2zm-6 9c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2zm3.1-9H8.9V6c0-1.71 1.39-3.1 3.1-3.1 1.71 0 3.1 1.39 3.1 3.1v2z"/>
                </svg>
                Batch Rating
                <span className={styles.comingSoonBadge}>Soon</span>
              </div>
            </li>
            {isAdmin && (
              <>
                <li aria-hidden="true">
                  <div className={styles.adminDivider}>Admin</div>
                </li>
                <li>
                  <NavLink to="/admin/settings" className={getLinkClass} onClick={closeSidebar}>
                    <svg className={styles.navIcon} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                      <path d="M3 17v2h6v-2H3zM3 5v2h10V5H3zm10 16v-2h8v-2h-8v-2h-2v6h2zM7 9v2H3v2h4v2h2V9H7zm14 4v-2H11v2h10zm-6-4h2V7h4V5h-4V3h-2v6z"/>
                    </svg>
                    Model Settings
                  </NavLink>
                </li>
                <li>
                  <NavLink to="/admin/run" className={getLinkClass} onClick={closeSidebar}>
                    <svg className={styles.navIcon} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                      <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 14.5v-9l6 4.5-6 4.5z"/>
                    </svg>
                    Model Run
                  </NavLink>
                </li>
                <li>
                  <NavLink to="/admin/users" className={getLinkClass} onClick={closeSidebar}>
                    <svg className={styles.navIcon} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                      <path d="M10 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4zm7.76-5.58l1.44-1.44-1.06-1.06-1.44 1.44c-.32-.21-.68-.35-1.07-.42L15.5 5h-1.5l-.13 1.94c-.39.07-.75.21-1.07.42L11.36 5.9l-1.06 1.06 1.44 1.44c-.21.32-.35.68-.42 1.07L9.38 9.5v1.5l1.94.13c.07.39.21.75.42 1.07L10.3 13.64l1.06 1.06 1.44-1.44c.32.21.68.35 1.07.42l.13 1.94H15.5l.13-1.94c.39-.07.75-.21 1.07-.42l1.44 1.44 1.06-1.06-1.44-1.44c.21-.32.35-.68.42-1.07l1.94-.13V9.5l-1.94-.13c-.07-.39-.21-.75-.42-1.07zM14.75 12c-.97 0-1.75-.78-1.75-1.75S13.78 8.5 14.75 8.5s1.75.78 1.75 1.75S15.72 12 14.75 12z"/>
                    </svg>
                    User Management
                  </NavLink>
                </li>
                <li>
                  <NavLink to="/admin/lumper-customers" className={getLinkClass} onClick={closeSidebar}>
                    <svg className={styles.navIcon} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                      <path d="M20 8h-3V4H3c-1.1 0-2 .9-2 2v11h2c0 1.66 1.34 3 3 3s3-1.34 3-3h6c0 1.66 1.34 3 3 3s3-1.34 3-3h2v-5l-3-4zm.5 1.5L22.46 12H17V9.5h3.5zM6 18c-.55 0-1-.45-1-1s.45-1 1-1 1 .45 1 1-.45 1-1 1zm2.22-3c-.55-.61-1.33-1-2.22-1s-1.67.39-2.22 1H3V6h12v9H8.22zM18 18c-.55 0-1-.45-1-1s.45-1 1-1 1 .45 1 1-.45 1-1 1z"/>
                    </svg>
                    Lumper Customers
                  </NavLink>
                </li>
              </>
            )}
          </ul>
        </nav>

        <main
          id="main-content"
          className={styles.main}
          tabIndex={-1}
        >
          <Outlet />
        </main>
      </div>
    </div>
  )
}
