import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { UserProvider } from './auth/UserProvider'
import AppShell from './components/AppShell'
import { AdminGuard } from './components/AppShell/AdminGuard'
import Home from './pages/Home'
import RateLookup from './pages/RateLookup'
import ModelSettingsPage from './pages/admin/ModelSettings'
import ModelRunPage from './pages/admin/ModelRun'
import UserManagementPage from './pages/admin/UserManagement'
import LumperManagementPage from './pages/admin/LumperCustomers'

export default function App() {
  return (
    <UserProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<AppShell />}>
            <Route path="/" element={<Home />} />
            <Route path="/rate-lookup" element={<RateLookup />} />
            <Route
              path="/admin/settings"
              element={<AdminGuard><ModelSettingsPage /></AdminGuard>}
            />
            <Route
              path="/admin/run"
              element={<AdminGuard><ModelRunPage /></AdminGuard>}
            />
            <Route
              path="/admin/users"
              element={<AdminGuard><UserManagementPage /></AdminGuard>}
            />
            <Route
              path="/admin/lumper-customers"
              element={<AdminGuard><LumperManagementPage /></AdminGuard>}
            />
          </Route>
        </Routes>
      </BrowserRouter>
    </UserProvider>
  )
}
