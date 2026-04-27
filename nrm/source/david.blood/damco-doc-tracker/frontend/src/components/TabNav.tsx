import { Tabs, Tab } from '@mui/material';
import DashboardIcon from '@mui/icons-material/Dashboard';
import AssessmentIcon from '@mui/icons-material/Assessment';
import { useNavigate, useLocation } from 'react-router-dom';

export default function TabNav() {
  const navigate = useNavigate();
  const location = useLocation();

  const currentTab = location.pathname.startsWith('/reports') ? 'reports' : 'dashboard';

  return (
    <Tabs
      value={currentTab}
      onChange={(_, value) => navigate(value === 'reports' ? '/reports' : '/')}
      aria-label="Main navigation"
      sx={{
        bgcolor: '#fff',
        borderBottom: '2px solid',
        borderColor: 'divider',
        px: { xs: 2, md: 4 },
        '& .MuiTab-root': { textTransform: 'none', fontWeight: 600, fontSize: 14, gap: 1 },
      }}
    >
      <Tab icon={<DashboardIcon />} iconPosition="start" label="Dashboard" value="dashboard" />
      <Tab icon={<AssessmentIcon />} iconPosition="start" label="Reports" value="reports" />
    </Tabs>
  );
}
