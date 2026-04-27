import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { UserProvider } from './auth/UserProvider'
import { NotificationProvider } from './context/NotificationContext'
import AppShell from './components/AppShell'
import { NotificationStack } from './components/Notification'
import ActiveReportsPage from './pages/ActiveReportsPage'
import InactiveReportsPage from './pages/InactiveReportsPage'

export default function App() {
  return (
    <BrowserRouter>
      <UserProvider>
        <NotificationProvider>
          <NotificationStack />
          <Routes>
            <Route element={<AppShell activeCount={0} inactiveCount={0} />}>
              <Route index element={<ActiveReportsPage />} />
              <Route path="inactive" element={<InactiveReportsPage />} />
            </Route>
          </Routes>
        </NotificationProvider>
      </UserProvider>
    </BrowserRouter>
  )
}
