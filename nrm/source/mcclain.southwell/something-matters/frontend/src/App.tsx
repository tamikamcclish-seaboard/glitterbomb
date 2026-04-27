import { BrowserRouter, Routes, Route } from 'react-router-dom';
import WelcomePage from './pages/WelcomePage';
import SignInPage from './pages/SignInPage';
import ConfirmationPage from './pages/ConfirmationPage';
import DashboardPage from './pages/admin/DashboardPage';
import HistoricalLogPage from './pages/admin/HistoricalLogPage';
import ContactsPage from './pages/admin/ContactsPage';
import AdminLayout from './components/AdminLayout';
import { UserProvider } from './auth/UserProvider';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Kiosk routes */}
        <Route path="/" element={<WelcomePage />} />
        <Route path="/sign-in" element={<SignInPage />} />
        <Route path="/confirmation" element={<ConfirmationPage />} />

        {/* Admin routes */}
        <Route element={<UserProvider><AdminLayout /></UserProvider>}>
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/log" element={<HistoricalLogPage />} />
          <Route path="/contacts" element={<ContactsPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
