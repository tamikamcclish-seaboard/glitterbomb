import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box, Typography, Button, Card, CardContent, CardActionArea, Grid,
  Dialog, DialogTitle, DialogContent, DialogContentText, DialogActions,
  IconButton, Chip, FormControl, InputLabel, Select, MenuItem, Stack, Paper,
  CircularProgress,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import DeleteIcon from '@mui/icons-material/Delete';
import CompareArrowsIcon from '@mui/icons-material/CompareArrows';
import { getScenarios, deleteScenario, type ScenarioSummary } from '../../api/scenarios';

const formatCurrency = (val: number) =>
  `$${val.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`;

export default function ScenarioListPage() {
  const navigate = useNavigate();
  const [scenarios, setScenarios] = useState<ScenarioSummary[]>([]);
  const [loading, setLoading] = useState(true);

  // Delete confirmation
  const [deleteTarget, setDeleteTarget] = useState<ScenarioSummary | null>(null);

  // Compare selections
  const [compareA, setCompareA] = useState<number | ''>('');
  const [compareB, setCompareB] = useState<number | ''>('');

  useEffect(() => { document.title = 'Scenarios — HELM'; }, []);

  const fetchScenarios = async () => {
    setLoading(true);
    try {
      const data = await getScenarios();
      setScenarios(data);
    } catch (err) {
      console.error('Failed to fetch scenarios:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchScenarios(); }, []);

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteScenario(deleteTarget.id);
      setDeleteTarget(null);
      fetchScenarios();
    } catch (err) {
      console.error('Failed to delete scenario:', err);
    }
  };

  return (
    <Box>
      {/* Header */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h4">Scenarios</Typography>
        <Button variant="contained" startIcon={<AddIcon />} onClick={() => navigate('/scenarios/new')}>
          New Scenario
        </Button>
      </Box>

      {/* Scenario Cards */}
      {loading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
          <CircularProgress />
        </Box>
      ) : scenarios.length === 0 ? (
        <Paper sx={{ py: 6, textAlign: 'center', border: '1px solid', borderColor: 'divider' }} elevation={0}>
          <Typography color="text.secondary" sx={{ mb: 2 }}>No scenarios yet</Typography>
          <Button variant="outlined" startIcon={<AddIcon />} onClick={() => navigate('/scenarios/new')}>
            Create Your First Scenario
          </Button>
        </Paper>
      ) : (
        <Grid container spacing={2} sx={{ mb: 4 }}>
          {scenarios.map((s) => (
            <Grid size={{ xs: 12, md: 6, lg: 4 }} key={s.id}>
              <Card variant="outlined" sx={{ height: '100%', position: 'relative' }}>
                <CardActionArea onClick={() => navigate(`/scenarios/${s.id}`)} sx={{ height: '100%' }}>
                  <CardContent>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 1 }}>
                      <Typography variant="h6" sx={{ fontWeight: 600, pr: 4 }}>{s.name}</Typography>
                      <Chip label={`FY ${s.fiscalYear}`} size="small" color="primary" variant="outlined" />
                    </Box>
                    {s.description && (
                      <Typography variant="body2" color="text.secondary" sx={{ mb: 2, minHeight: 40 }}>
                        {s.description}
                      </Typography>
                    )}
                    <Stack direction="row" spacing={3} sx={{ mb: 1 }}>
                      <Box>
                        <Typography variant="caption" color="text.secondary">Total Included</Typography>
                        <Typography variant="h6" sx={{ fontWeight: 700, fontFamily: 'monospace' }}>
                          {formatCurrency(s.totalIncluded)}
                        </Typography>
                      </Box>
                      <Box>
                        <Typography variant="caption" color="text.secondary">Items</Typography>
                        <Typography variant="h6" sx={{ fontWeight: 700 }}>
                          {s.itemCount}
                        </Typography>
                      </Box>
                    </Stack>
                    <Typography variant="caption" color="text.secondary">
                      Created by {s.createdBy.firstName} {s.createdBy.lastName} · {new Date(s.createdAt).toLocaleDateString()}
                    </Typography>
                  </CardContent>
                </CardActionArea>
                <IconButton
                  size="small"
                  aria-label="Delete scenario"
                  sx={{ position: 'absolute', top: 8, right: 8, zIndex: 1 }}
                  onClick={(e) => {
                    e.stopPropagation();
                    setDeleteTarget(s);
                  }}
                >
                  <DeleteIcon fontSize="small" />
                </IconButton>
              </Card>
            </Grid>
          ))}
        </Grid>
      )}

      {/* Compare Section */}
      {scenarios.length >= 2 && (
        <Paper sx={{ p: 3, border: '1px solid', borderColor: 'divider' }} elevation={0}>
          <Typography variant="h6" sx={{ mb: 2 }}>
            <CompareArrowsIcon sx={{ verticalAlign: 'middle', mr: 1 }} />
            Compare Scenarios
          </Typography>
          <Stack direction="row" spacing={2} sx={{ alignItems: 'center' }}>
            <FormControl size="small" sx={{ minWidth: 200 }}>
              <InputLabel>Scenario A</InputLabel>
              <Select
                value={compareA}
                label="Scenario A"
                onChange={(e) => setCompareA(e.target.value as number)}
              >
                {scenarios.map((s) => (
                  <MenuItem key={s.id} value={s.id} disabled={s.id === compareB}>
                    {s.name} (FY {s.fiscalYear})
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
            <Typography color="text.secondary">vs</Typography>
            <FormControl size="small" sx={{ minWidth: 200 }}>
              <InputLabel>Scenario B</InputLabel>
              <Select
                value={compareB}
                label="Scenario B"
                onChange={(e) => setCompareB(e.target.value as number)}
              >
                {scenarios.map((s) => (
                  <MenuItem key={s.id} value={s.id} disabled={s.id === compareA}>
                    {s.name} (FY {s.fiscalYear})
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
            <Button
              variant="contained"
              disabled={!compareA || !compareB}
              onClick={() => navigate(`/scenarios/compare?a=${compareA}&b=${compareB}`)}
            >
              Compare
            </Button>
          </Stack>
        </Paper>
      )}

      {/* Delete Confirmation Dialog */}
      <Dialog open={!!deleteTarget} onClose={() => setDeleteTarget(null)}>
        <DialogTitle>Delete Scenario</DialogTitle>
        <DialogContent>
          <DialogContentText>
            Are you sure you want to delete &quot;{deleteTarget?.name}&quot;? This action cannot be undone.
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteTarget(null)}>Cancel</Button>
          <Button onClick={handleDelete} color="error" variant="contained">Delete</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
