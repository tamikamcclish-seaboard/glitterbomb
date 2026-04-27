import { useNavigate } from 'react-router-dom';
import { useEffect } from 'react';
import {
  Box, Typography, Card, CardContent, CardActionArea, Grid,
} from '@mui/material';
import PeopleIcon from '@mui/icons-material/People';
import AccountTreeIcon from '@mui/icons-material/AccountTree';
import NotificationsIcon from '@mui/icons-material/Notifications';
import TableChartIcon from '@mui/icons-material/TableChart';
import HistoryIcon from '@mui/icons-material/History';
import TuneIcon from '@mui/icons-material/Tune';

const settingsCards = [
  { title: 'Users', description: 'Manage user accounts, roles, and segment visibility', icon: PeopleIcon, path: '/settings/users' },
  { title: 'Approval Routes', description: 'Configure multi-step approval workflows', icon: AccountTreeIcon, path: '/settings/approval-routes' },
  { title: 'Reminder Settings', description: 'Configure approval reminder schedules', icon: NotificationsIcon, path: '/settings/reminders' },
  { title: 'Lookup Tables', description: 'Manage categories, priorities, and other reference data', icon: TableChartIcon, path: '/settings/lookups' },
  { title: 'Audit Log', description: 'View all system activity and changes', icon: HistoryIcon, path: '/settings/audit-log' },
  { title: 'Custom Fields', description: 'Configure custom field sections and fields for investments', icon: TuneIcon, path: '/settings/custom-fields' },
];

export default function SettingsPage() {
  const navigate = useNavigate();

  useEffect(() => { document.title = 'Settings — HELM'; }, []);

  return (
    <Box>
      <Typography variant="h4" sx={{ fontWeight: 700, mb: 3 }}>
        Settings
      </Typography>

      <Grid container spacing={3}>
        {settingsCards.map((card) => (
          <Grid size={{ xs: 12, sm: 6, md: 4 }} key={card.title}>
            <Card>
              <CardActionArea onClick={() => navigate(card.path)} sx={{ p: 1 }}>
                <CardContent sx={{ display: 'flex', alignItems: 'flex-start', gap: 2 }}>
                  <card.icon sx={{ fontSize: 40, color: 'primary.main', mt: 0.5 }} />
                  <Box>
                    <Typography variant="h6" sx={{ fontWeight: 600 }}>
                      {card.title}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      {card.description}
                    </Typography>
                  </Box>
                </CardContent>
              </CardActionArea>
            </Card>
          </Grid>
        ))}
      </Grid>
    </Box>
  );
}
