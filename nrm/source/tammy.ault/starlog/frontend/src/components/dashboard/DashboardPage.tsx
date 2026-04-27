import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import Chip from '@mui/material/Chip';
import LinearProgress from '@mui/material/LinearProgress';
import Typography from '@mui/material/Typography';
import Alert from '@mui/material/Alert';
import EventNoteIcon from '@mui/icons-material/EventNote';
import BoltIcon from '@mui/icons-material/Bolt';
import EditIcon from '@mui/icons-material/Edit';
import { useAuth } from '../../auth/useAuth';
import { useDashboard } from '../../api/hooks/useDashboard';
import { LoadingSkeleton, EmptyState } from '../shared';
import { WeekSelector } from './WeekSelector';
import { HoursBreakdownChart } from './HoursBreakdownChart';
import { WeeklyTrendChart } from './WeeklyTrendChart';

function getMonday(date: Date): Date {
  const d = new Date(date);
  const day = d.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diff);
  d.setHours(0, 0, 0, 0);
  return d;
}

function getWeekNumber(date: Date): number {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() + 3 - ((d.getDay() + 6) % 7));
  const week1 = new Date(d.getFullYear(), 0, 4);
  return 1 + Math.round(((d.getTime() - week1.getTime()) / 86400000 - 3 + ((week1.getDay() + 6) % 7)) / 7);
}

function formatShortRange(monday: Date): string {
  const friday = new Date(monday);
  friday.setDate(monday.getDate() + 4);
  const monMonth = monday.toLocaleDateString('en-US', { month: 'short' });
  const monDay = monday.getDate();
  const friDay = friday.getDate();
  const year = friday.getFullYear();
  return `${monMonth} ${monDay}–${friDay}, ${year}`;
}

export function DashboardPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [selectedWeek, setSelectedWeek] = useState(() => getMonday(new Date()));
  const { data, isLoading, error, refetch } = useDashboard(selectedWeek);

  const combinedBreakdown = useMemo(() => {
    const items: { name: string; hours: number; percentage: number; isProject: boolean }[] = [];
    if (data?.breakdownByProject) {
      for (const entry of data.breakdownByProject) {
        items.push({ name: entry.name, hours: entry.hours, percentage: entry.percentage, isProject: true });
      }
    }
    if (data?.breakdownByCategory) {
      for (const entry of data.breakdownByCategory) {
        items.push({ name: entry.name, hours: entry.hours, percentage: entry.percentage, isProject: false });
      }
    }
    return items;
  }, [data]);

  const trendData = useMemo(() => {
    if (!data?.monthlyTrend) return [];
    return data.monthlyTrend.map((t) => ({
      weekStart: t.weekStartDate,
      totalHours: t.totalHours,
    }));
  }, [data]);

  const firstName = user?.displayName.split(' ')[0] ?? 'there';
  const hoursLogged = data?.currentWeekHours ?? 0;
  const standardHours = data?.standardHours ?? 40;
  const isOverThreshold = data?.isOverThreshold ?? false;
  const percentage = standardHours > 0 ? Math.min(100, Math.round((hoursLogged / standardHours) * 100)) : 0;
  const weekNum = getWeekNumber(selectedWeek);
  const weekSubtitle = `Week ${weekNum} · ${formatShortRange(selectedWeek)}`;
  const statusLabel = data?.status ?? 'Draft';
  const activeProjects = data?.breakdownByProject ?? [];
  const projectNames = activeProjects.map((p) => p.name).join(', ');

  if (error) {
    return (
      <Box sx={{ p: 3 }}>
        <Alert
          severity="error"
          action={
            <Button color="inherit" size="small" onClick={refetch}>
              Retry
            </Button>
          }
        >
          {error}
        </Alert>
      </Box>
    );
  }

  if (isLoading) {
    return (
      <Box sx={{ p: 3 }}>
        <Box sx={{ mb: 3 }}>
          <LoadingSkeleton variant="card" />
        </Box>
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: '1fr', md: 'repeat(3, 1fr)' },
            gap: 2,
            mb: 3,
          }}
        >
          <LoadingSkeleton variant="card" />
          <LoadingSkeleton variant="card" />
          <LoadingSkeleton variant="card" />
        </Box>
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: '1fr', md: 'repeat(2, 1fr)' },
            gap: 2,
          }}
        >
          <LoadingSkeleton variant="chart" />
          <LoadingSkeleton variant="chart" />
        </Box>
      </Box>
    );
  }

  if (!data) {
    return (
      <Box sx={{ p: 3 }}>
        <EmptyState
          icon={<EventNoteIcon />}
          title="No Dashboard Data"
          description="There's no time entry data for this week yet. Start logging your hours!"
          action={{
            label: 'Enter Time',
            onClick: () => navigate('/time-entry'),
          }}
        />
      </Box>
    );
  }

  return (
    <Box sx={{ p: 3 }}>
      {/* Header: Greeting + Enter Time button */}
      <Box
        sx={{
          display: 'flex',
          alignItems: 'flex-start',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 2,
          mb: 3,
        }}
      >
        <Box>
          <Typography variant="h1">
            Good morning, {firstName}!
          </Typography>
          <Typography variant="body2" sx={{ color: 'text.secondary', mt: 0.5 }}>
            {weekSubtitle}
          </Typography>
        </Box>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <WeekSelector selectedWeek={selectedWeek} onWeekChange={setSelectedWeek} />
          <Button
            variant="contained"
            color="primary"
            startIcon={<BoltIcon />}
            onClick={() => navigate('/time-entry')}
          >
            Enter Time
          </Button>
        </Box>
      </Box>

      {/* Three metric cards row */}
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', md: 'repeat(3, 1fr)' },
          gap: 2,
          mb: 3,
        }}
      >
        {/* HOURS THIS WEEK */}
        <Card
          elevation={1}
          sx={{
            borderRadius: 3,
            overflow: 'hidden',
            backgroundColor: 'background.card',
            transition: 'transform 0.2s, box-shadow 0.2s',
            '&:hover': { transform: 'translateY(-2px)', boxShadow: 3 },
          }}
        >
          <Box sx={{ height: 4, bgcolor: 'primary.main' }} />
          <Box sx={{ p: 2.5 }}>
            <Typography variant="h3" sx={{ mb: 1.5 }}>
              Hours This Week
            </Typography>
            <Typography
              sx={{ fontSize: 36, fontWeight: 900, lineHeight: 1.2, color: isOverThreshold ? 'error.main' : 'primary.main' }}
            >
              {hoursLogged}
              <Typography component="span" sx={{ fontSize: 16, fontWeight: 400, color: 'text.secondary' }}>
                {' '}/ {standardHours} hrs
              </Typography>
            </Typography>
            <Typography variant="body2" sx={{ color: 'text.secondary', mt: 0.5, mb: 1 }}>
              {percentage}% of target
            </Typography>
            <LinearProgress
              variant="determinate"
              value={percentage}
              sx={{
                height: 8,
                borderRadius: 4,
                backgroundColor: 'rgba(0,0,0,0.06)',
                '& .MuiLinearProgress-bar': {
                  borderRadius: 4,
                  backgroundColor: isOverThreshold ? 'error.main' : 'primary.main',
                },
              }}
            />
          </Box>
        </Card>

        {/* STATUS */}
        <Card
          elevation={1}
          sx={{
            borderRadius: 3,
            overflow: 'hidden',
            backgroundColor: 'background.card',
            transition: 'transform 0.2s, box-shadow 0.2s',
            '&:hover': { transform: 'translateY(-2px)', boxShadow: 3 },
          }}
        >
          <Box sx={{ height: 4, bgcolor: '#4CAF50' }} />
          <Box sx={{ p: 2.5 }}>
            <Typography variant="h3" sx={{ mb: 1.5 }}>
              Status
            </Typography>
            <Box sx={{ mb: 1 }}>
              <Chip
                icon={<EditIcon sx={{ fontSize: '14px !important' }} />}
                label={statusLabel}
                size="small"
                sx={{
                  bgcolor: statusLabel === 'Draft' ? '#E3F2FD' : statusLabel === 'Submitted' ? '#FFF3E0' : '#E8F5E9',
                  color: statusLabel === 'Draft' ? '#1565C0' : statusLabel === 'Submitted' ? '#E65100' : '#2E7D32',
                  border: statusLabel === 'Draft' ? '1px solid #90CAF9' : statusLabel === 'Submitted' ? '1px solid #FFCC80' : '1px solid #A5D6A7',
                  fontWeight: 700,
                  fontSize: 12,
                }}
              />
            </Box>
            <Typography variant="body2" sx={{ color: 'text.secondary' }}>
              {statusLabel === 'Draft'
                ? `Not yet submitted for Week ${weekNum}`
                : statusLabel === 'Submitted'
                  ? `Submitted for Week ${weekNum}`
                  : `Approved for Week ${weekNum}`}
            </Typography>
          </Box>
        </Card>

        {/* PROJECTS ACTIVE */}
        <Card
          elevation={1}
          sx={{
            borderRadius: 3,
            overflow: 'hidden',
            backgroundColor: 'background.card',
            transition: 'transform 0.2s, box-shadow 0.2s',
            '&:hover': { transform: 'translateY(-2px)', boxShadow: 3 },
          }}
        >
          <Box sx={{ height: 4, bgcolor: '#F0682E' }} />
          <Box sx={{ p: 2.5 }}>
            <Typography variant="h3" sx={{ mb: 1.5 }}>
              Projects Active
            </Typography>
            <Typography
              sx={{ fontSize: 36, fontWeight: 900, lineHeight: 1.2, color: '#F0682E' }}
            >
              {activeProjects.length}
            </Typography>
            <Typography variant="body2" sx={{ color: 'text.secondary', mt: 0.5 }}>
              {projectNames || 'No active projects'}
            </Typography>
          </Box>
        </Card>
      </Box>

      {/* Charts Row — side by side */}
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' },
          gap: 2,
        }}
      >
        {/* WEEKLY BREAKDOWN */}
        <HoursBreakdownChart data={combinedBreakdown} monthlyData={trendData} title="Weekly Breakdown" />

        {/* MONTHLY TREND */}
        <WeeklyTrendChart data={trendData} />
      </Box>
    </Box>
  );
}
