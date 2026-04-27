import { Routes, Route, Navigate } from 'react-router-dom'
import { AppLayout } from '../layout/AppLayout'
import {
  DashboardPage,
  WorkItemsPage,
  DelegationDecayPage,
  OnHoldReviewPage,
  ClosedItemsPage,
  CancelledItemsPage,
  SettingsPage,
} from '../pages'

export function AppRouter() {
  return (
    <AppLayout>
      <Routes>
        <Route path="/"            element={<DashboardPage />} />
        <Route path="/work-items"  element={<WorkItemsPage />} />
        <Route path="/decay"       element={<DelegationDecayPage />} />
        <Route path="/on-hold"     element={<OnHoldReviewPage />} />
        <Route path="/closed"      element={<ClosedItemsPage />} />
        <Route path="/cancelled"   element={<CancelledItemsPage />} />
        <Route path="/settings"    element={<SettingsPage />} />
        <Route path="*"            element={<Navigate to="/" replace />} />
      </Routes>
    </AppLayout>
  )
}
