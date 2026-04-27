import CloudDoneRoundedIcon from '@mui/icons-material/CloudDoneRounded';
import EventRoundedIcon from '@mui/icons-material/EventRounded';
import RefreshRoundedIcon from '@mui/icons-material/RefreshRounded';
import { Box, Chip, CircularProgress, IconButton, Paper, Stack, Tooltip, Typography } from '@mui/material';
import { format } from 'date-fns';
import { useCallback, useMemo, useState } from 'react';
import seaboardFoodsMark from '../../SeaboardFoods_logo.png';
import { useWorkbookData } from '../context/WorkbookDataContext';
import type { WorkbookData } from '../types';

interface HeroPanelProps {
  selectedApplicationCount: number;
  selectedServerCount: number;
  onRefreshData?: () => Promise<void>;
}

export default function HeroPanel({ selectedApplicationCount, selectedServerCount, onRefreshData }: HeroPanelProps) {
  const { workbookData } = useWorkbookData();
  const [refreshing, setRefreshing] = useState(false);

  const generatedAtLabel = useMemo(
    () => format(new Date(workbookData.generatedAt), "MMM d, yyyy 'at' h:mm a"),
    [workbookData.generatedAt],
  );

  const handleRefresh = useCallback(async () => {
    if (!onRefreshData || refreshing) return;
    setRefreshing(true);
    try {
      await onRefreshData();
    } finally {
      setRefreshing(false);
    }
  }, [onRefreshData, refreshing]);

  return (
    <Paper className="hero-panel" elevation={0}>
      <Box className="hero-copy">
        <Box className="hero-brand">
          <img src={seaboardFoodsMark} alt="Seaboard Foods" className="hero-brand__mark" />
        </Box>
        <Typography variant="overline" className="hero-kicker">
          Solutions Delivery resilience planning
        </Typography>
        <Typography variant="h1">SD DR Exercise Tracker</Typography>
        <Typography className="hero-description">
          Use the workbook-backed catalog below to define the DR window, select application groups, and monitor which servers need to be ready in the DR environment.
        </Typography>
        <Stack direction={{ xs: 'column', md: 'row' }} spacing={1.5} className="hero-chip-row" sx={{ alignItems: 'center' }}>
          <Chip icon={<EventRoundedIcon />} label={`Source sheet: ${workbookData.sourceSheet}`} color="primary" variant="outlined" />
          <Chip icon={<CloudDoneRoundedIcon />} label={`Data refreshed ${generatedAtLabel}`} variant="outlined" />
          {onRefreshData && (
            <Tooltip title="Refresh data from workbook">
              <span>
                <IconButton
                  size="small"
                  onClick={handleRefresh}
                  disabled={refreshing}
                  aria-label="Refresh data"
                  sx={{ ml: -0.5 }}
                >
                  {refreshing ? <CircularProgress size={18} /> : <RefreshRoundedIcon fontSize="small" />}
                </IconButton>
              </span>
            </Tooltip>
          )}
        </Stack>
      </Box>
      <Box className="hero-stats-grid">
        <Paper className="metric-card metric-card--blue" elevation={0}>
          <Typography className="metric-label">VPG applications</Typography>
          <Typography className="metric-value">{workbookData.applicationCount}</Typography>
          <Typography className="metric-subvalue">{workbookData.sdApplicationCount} owned by Solutions Delivery</Typography>
        </Paper>
        <Paper className="metric-card metric-card--orange" elevation={0}>
          <Typography className="metric-label">Servers under coverage</Typography>
          <Typography className="metric-value">{workbookData.serverCount}</Typography>
        </Paper>
        <Paper className="metric-card" elevation={0}>
          <Typography className="metric-label">Selection footprint</Typography>
          <Typography className="metric-value">{selectedApplicationCount}</Typography>
          <Typography className="metric-subvalue">{selectedServerCount} servers selected</Typography>
        </Paper>
      </Box>
    </Paper>
  );
}
