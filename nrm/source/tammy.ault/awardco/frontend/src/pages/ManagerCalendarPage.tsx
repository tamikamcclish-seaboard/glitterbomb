import { useEffect, useState } from 'react';
import {
  Typography, Box, Alert, CircularProgress, Card, CardContent, Grid, Chip, Avatar,
  ToggleButton, ToggleButtonGroup, Divider
} from '@mui/material';
import CalendarMonthIcon from '@mui/icons-material/CalendarMonth';
import ListIcon from '@mui/icons-material/List';
import CakeIcon from '@mui/icons-material/Cake';
import WorkIcon from '@mui/icons-material/Work';
import EmptyState from '../components/shared/EmptyState';
import { recognitionApi } from '../api/recognitionApi';
import type { RecognitionEvent } from '../types/models';

const eventIcons: Record<string, typeof CakeIcon> = {
  Birthday: CakeIcon,
  Anniversary: WorkIcon,
};

export default function ManagerCalendarPage() {
  const [events, setEvents] = useState<RecognitionEvent[]>([]);
  const [view, setView] = useState<'list' | 'calendar'>('list');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    recognitionApi.upcoming()
      .then(r => setEvents(r.data))
      .catch(() => setError('Failed to load upcoming events'))
      .finally(() => setLoading(false));
  }, []);

  const grouped = events.reduce<Record<string, RecognitionEvent[]>>((acc, e) => {
    const month = new Date(e.eventDate).toLocaleString('default', { month: 'long', year: 'numeric' });
    (acc[month] = acc[month] || []).push(e);
    return acc;
  }, {});

  if (loading) return <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}><CircularProgress /></Box>;
  if (error) return <Alert severity="error">{error}</Alert>;

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h1">Upcoming Events</Typography>
        <ToggleButtonGroup value={view} exclusive onChange={(_, v) => v && setView(v)} size="small">
          <ToggleButton value="list"><ListIcon /></ToggleButton>
          <ToggleButton value="calendar"><CalendarMonthIcon /></ToggleButton>
        </ToggleButtonGroup>
      </Box>

      {!events.length ? <EmptyState message="No upcoming events in the next 90 days" /> : (
        Object.entries(grouped).map(([month, items]) => (
          <Box key={month} sx={{ mb: 3 }}>
            <Typography variant="h2" gutterBottom>{month}</Typography>
            <Divider sx={{ mb: 2 }} />
            <Grid container spacing={2}>
              {items.map(e => {
                const Icon = eventIcons[e.eventType] || WorkIcon;
                const daysUntil = Math.ceil((new Date(e.eventDate).getTime() - Date.now()) / 86400000);
                return (
                  <Grid size={{ xs: 12, sm: 6, md: 4 }} key={e.id}>
                    <Card sx={{ display: 'flex', alignItems: 'center', p: 2 }}>
                      <Avatar sx={{ bgcolor: 'primary.main', mr: 2 }}><Icon /></Avatar>
                      <CardContent sx={{ p: 0, '&:last-child': { pb: 0 }, flex: 1 }}>
                        <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>{e.employeeName}</Typography>
                        <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
                          <Chip label={e.eventType} size="small" color="primary" variant="outlined" />
                          {e.yearsOfService && <Typography variant="caption">{e.yearsOfService} years</Typography>}
                        </Box>
                        <Typography variant="caption" color="text.secondary">
                          {new Date(e.eventDate).toLocaleDateString()} • {daysUntil > 0 ? `${daysUntil} days away` : 'Today!'}
                        </Typography>
                      </CardContent>
                    </Card>
                  </Grid>
                );
              })}
            </Grid>
          </Box>
        ))
      )}
    </Box>
  );
}
