import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AppShell } from "./components/AppShell";
import { MonitoringDashboard } from "./pages/MonitoringDashboard";
import { LoadLookup } from "./pages/LoadLookup";

export default function App() {
  return (
    <BrowserRouter>
      <AppShell>
        <Routes>
          <Route path="/" element={<MonitoringDashboard />} />
          <Route path="/lookup" element={<LoadLookup />} />
        </Routes>
      </AppShell>
    </BrowserRouter>
  );
}
