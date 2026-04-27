import { BrowserRouter, Routes, Route, Navigate, Outlet } from 'react-router-dom'
import { UserProvider } from './auth/UserProvider'
import { SessionProvider } from './store/SessionProvider'
import Layout from './components/layout/Layout'
import RoleSelectionPage from './pages/RoleSelectionPage'
import ProjectListPage from './pages/ProjectListPage'
import ProjectOverviewPage from './pages/ProjectOverviewPage'
import ProjectSetupPage from './pages/ProjectSetupPage'
import IssueListPage from './pages/IssueListPage'
import IssueDetailPage from './pages/IssueDetailPage'
import CreateEditIssuePage from './pages/CreateEditIssuePage'
import MilestonesPage from './pages/MilestonesPage'
import DashboardPage from './pages/DashboardPage'
import ReportsPage from './pages/ReportsPage'
import TeamsPage from './pages/TeamsPage'
import ProjectRolesPage from './pages/ProjectRolesPage'

function LayoutRoute() {
  return (
    <Layout>
      <Outlet />
    </Layout>
  )
}

const App = () => {
  return (
    <BrowserRouter>
      <UserProvider>
        <SessionProvider>
          <Routes>
            {/* Full-screen routes (no shell) */}
            <Route path="/select-role" element={<RoleSelectionPage />} />

            {/* Shell routes */}
            <Route element={<LayoutRoute />}>
              <Route path="/" element={<DashboardPage />} />
              {/* Project overview — selector + metadata + issues (Navigation > Projects) */}
              <Route path="/project" element={<ProjectOverviewPage />} />
              <Route path="/project/:code" element={<ProjectOverviewPage />} />
              {/* Project management (Settings > Manage Projects) */}
              <Route path="/projects" element={<ProjectListPage />} />
              <Route path="/projects/new" element={<ProjectSetupPage />} />
              <Route path="/projects/:code/setup" element={<ProjectSetupPage />} />
              {/* Issues */}
              <Route path="/projects/:code/issues/new" element={<CreateEditIssuePage />} />
              <Route path="/projects/:code/issues/number/:num/edit" element={<CreateEditIssuePage />} />
              <Route path="/projects/:code/issues/number/:num" element={<IssueDetailPage />} />
              <Route path="/projects/:code/issues" element={<IssueListPage />} />
              <Route path="/projects/:code/milestones" element={<MilestonesPage />} />
              <Route path="/projects/:code/reports" element={<ReportsPage />} />
              {/* Settings */}
              <Route path="/settings/teams" element={<TeamsPage />} />
              <Route path="/settings/roles" element={<ProjectRolesPage />} />
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </SessionProvider>
      </UserProvider>
    </BrowserRouter>
  )
}

export default App