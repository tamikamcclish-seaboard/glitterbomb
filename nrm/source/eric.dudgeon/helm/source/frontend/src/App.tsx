import { BrowserRouter, Routes, Route } from 'react-router-dom';
import AppLayout from './components/layout/AppLayout';
import InvestmentListPage from './pages/investments/InvestmentListPage';
import InvestmentDetailPage from './pages/investments/InvestmentDetailPage';
import InvestmentFormPage from './pages/investments/InvestmentFormPage';
import InvestmentUploadPage from './pages/investments/InvestmentUploadPage';
import MyApprovalsPage from './pages/approvals/MyApprovalsPage';
import BudgetSummaryPage from './pages/budgets/BudgetSummaryPage';
import BudgetDetailPage from './pages/budgets/BudgetDetailPage';
import BudgetFormPage from './pages/budgets/BudgetFormPage';
import ForecastSummaryPage from './pages/forecasts/ForecastSummaryPage';
import ForecastDetailPage from './pages/forecasts/ForecastDetailPage';
import ForecastFormPage from './pages/forecasts/ForecastFormPage';
import AnalyticsDashboardPage from './pages/analytics/AnalyticsDashboardPage';
import ReportListPage from './pages/reports/ReportListPage';
import ReportBuilderPage from './pages/reports/ReportBuilderPage';
import ReportRunPage from './pages/reports/ReportRunPage';
import ScenarioListPage from './pages/scenarios/ScenarioListPage';
import ScenarioCreatePage from './pages/scenarios/ScenarioCreatePage';
import ScenarioDetailPage from './pages/scenarios/ScenarioDetailPage';
import ScenarioComparePage from './pages/scenarios/ScenarioComparePage';
import SettingsPage from './pages/settings/SettingsPage';
import UserListPage from './pages/settings/UserListPage';
import UserFormPage from './pages/settings/UserFormPage';
import WorkflowViewerPage from './pages/settings/WorkflowViewerPage';
import ApprovalRouteFormPage from './pages/settings/ApprovalRouteFormPage';
import LookupsPage from './pages/settings/LookupsPage';
import AuditLogPage from './pages/settings/AuditLogPage';
import ReminderSettingsPage from './pages/settings/ReminderSettingsPage';
import CustomFieldsPage from './pages/settings/CustomFieldsPage';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<AppLayout />}>
          <Route path="/" element={<AnalyticsDashboardPage />} />
          <Route path="/investments" element={<InvestmentListPage />} />
          <Route path="/investments/new" element={<InvestmentFormPage />} />
          <Route path="/investments/upload" element={<InvestmentUploadPage />} />
          <Route path="/investments/:id" element={<InvestmentDetailPage />} />
          <Route path="/investments/:id/edit" element={<InvestmentFormPage />} />
          <Route path="/approvals" element={<MyApprovalsPage />} />
          <Route path="/budgets" element={<BudgetSummaryPage />} />
          <Route path="/budgets/new" element={<BudgetFormPage />} />
          <Route path="/budgets/:id" element={<BudgetDetailPage />} />
          <Route path="/budgets/:id/edit" element={<BudgetFormPage />} />
          <Route path="/forecasts" element={<ForecastSummaryPage />} />
          <Route path="/forecasts/new" element={<ForecastFormPage />} />
          <Route path="/forecasts/:id" element={<ForecastDetailPage />} />
          <Route path="/forecasts/:id/edit" element={<ForecastFormPage />} />
          <Route path="/analytics" element={<AnalyticsDashboardPage />} />
          <Route path="/reports" element={<ReportListPage />} />
          <Route path="/reports/new" element={<ReportBuilderPage />} />
          <Route path="/reports/:id/edit" element={<ReportBuilderPage />} />
          <Route path="/reports/:id/run" element={<ReportRunPage />} />
          <Route path="/scenarios" element={<ScenarioListPage />} />
          <Route path="/scenarios/new" element={<ScenarioCreatePage />} />
          <Route path="/scenarios/compare" element={<ScenarioComparePage />} />
          <Route path="/scenarios/:id" element={<ScenarioDetailPage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="/settings/users" element={<UserListPage />} />
          <Route path="/settings/users/new" element={<UserFormPage />} />
          <Route path="/settings/users/:id/edit" element={<UserFormPage />} />
          <Route path="/settings/workflow" element={<WorkflowViewerPage />} />
          <Route path="/settings/approval-routes" element={<WorkflowViewerPage />} />
          <Route path="/settings/approval-routes/new" element={<ApprovalRouteFormPage />} />
          <Route path="/settings/approval-routes/:id/edit" element={<ApprovalRouteFormPage />} />
          <Route path="/settings/lookups" element={<LookupsPage />} />
          <Route path="/settings/audit-log" element={<AuditLogPage />} />
          <Route path="/settings/reminders" element={<ReminderSettingsPage />} />
          <Route path="/settings/custom-fields" element={<CustomFieldsPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;
