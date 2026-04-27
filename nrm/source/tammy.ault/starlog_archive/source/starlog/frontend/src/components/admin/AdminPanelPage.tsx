import { useState, type SyntheticEvent } from 'react';
import Box from '@mui/material/Box';
import Tab from '@mui/material/Tab';
import Tabs from '@mui/material/Tabs';
import Typography from '@mui/material/Typography';
import FolderIcon from '@mui/icons-material/Folder';
import TaskAltIcon from '@mui/icons-material/TaskAlt';
import PeopleIcon from '@mui/icons-material/People';
import SupervisorAccountIcon from '@mui/icons-material/SupervisorAccount';
import EmailIcon from '@mui/icons-material/Email';
import SettingsIcon from '@mui/icons-material/Settings';
import { ProjectsTab } from './ProjectsTab';
import { TasksTab } from './TasksTab';
import { UsersTab } from './UsersTab';
import { ManagerAssignmentsTab } from './ManagerAssignmentsTab';
import { EmailSettingsTab } from './EmailSettingsTab';
import { SystemSettingsTab } from './SystemSettingsTab';

// ── Tab definitions ──

interface TabDef {
  label: string;
  icon: React.ReactElement;
}

const ADMIN_TABS: TabDef[] = [
  { label: 'Projects', icon: <FolderIcon /> },
  { label: 'Tasks', icon: <TaskAltIcon /> },
  { label: 'Users', icon: <PeopleIcon /> },
  { label: 'Manager Assignments', icon: <SupervisorAccountIcon /> },
  { label: 'Email Settings', icon: <EmailIcon /> },
  { label: 'System Settings', icon: <SettingsIcon /> },
];

// ── Tab panel wrapper ──

interface TabPanelProps {
  index: number;
  activeIndex: number;
  children: React.ReactNode;
}

function TabPanel({ index, activeIndex, children }: TabPanelProps) {
  if (index !== activeIndex) return null;
  return (
    <Box
      role="tabpanel"
      id={`admin-tabpanel-${index}`}
      aria-labelledby={`admin-tab-${index}`}
      sx={{ py: 3 }}
    >
      {children}
    </Box>
  );
}

// ── Main component ──

export function AdminPanelPage() {
  const [activeTab, setActiveTab] = useState(0);

  const handleTabChange = (_event: SyntheticEvent, newValue: number) => {
    setActiveTab(newValue);
  };

  return (
    <Box>
      <Typography variant="h4" sx={{ mb: 3 }}>
        Administration
      </Typography>

      <Tabs
        value={activeTab}
        onChange={handleTabChange}
        variant="scrollable"
        scrollButtons="auto"
        aria-label="Admin panel tabs"
        sx={{
          borderBottom: 1,
          borderColor: 'divider',
          '& .MuiTab-root': {
            textTransform: 'none',
            fontWeight: 600,
            minHeight: 48,
          },
        }}
      >
        {ADMIN_TABS.map((tab, i) => (
          <Tab
            key={tab.label}
            icon={tab.icon}
            iconPosition="start"
            label={tab.label}
            id={`admin-tab-${i}`}
            aria-controls={`admin-tabpanel-${i}`}
          />
        ))}
      </Tabs>

      <TabPanel index={0} activeIndex={activeTab}>
        <ProjectsTab />
      </TabPanel>
      <TabPanel index={1} activeIndex={activeTab}>
        <TasksTab />
      </TabPanel>
      <TabPanel index={2} activeIndex={activeTab}>
        <UsersTab />
      </TabPanel>
      <TabPanel index={3} activeIndex={activeTab}>
        <ManagerAssignmentsTab />
      </TabPanel>
      <TabPanel index={4} activeIndex={activeTab}>
        <EmailSettingsTab />
      </TabPanel>
      <TabPanel index={5} activeIndex={activeTab}>
        <SystemSettingsTab />
      </TabPanel>
    </Box>
  );
}
