import { useState, useEffect, useMemo, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Box, Typography, Button, Paper, Table, TableBody, TableCell,
  TableContainer, TableHead, TableRow, Switch, Chip, Stack, TextField,
  InputAdornment, IconButton, CircularProgress, Dialog, DialogTitle,
  DialogContent, DialogContentText, DialogActions, Card, CardContent,
  Tooltip,
} from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import DeleteIcon from '@mui/icons-material/Delete';
import EditIcon from '@mui/icons-material/Edit';
import CheckIcon from '@mui/icons-material/Check';
import CloseIcon from '@mui/icons-material/Close';
import SearchIcon from '@mui/icons-material/Search';
import {
  getScenario, updateScenario, toggleScenarioItem, updateScenarioItem,
  deleteScenario, type ScenarioDetail, type ScenarioItemDetail,
} from '../../api/scenarios';

const formatCurrency = (val: number | null) =>
  val != null ? `$${val.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}` : '—';

const formatCategory = (cat: string) =>
  cat.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());

function actionChip(action: string) {
  switch (action) {
    case 'INCLUDE': return <Chip label="Include" color="success" size="small" />;
    case 'EXCLUDE': return <Chip label="Exclude" color="error" size="small" />;
    case 'MODIFY':  return <Chip label="Modify" color="warning" size="small" />;
    default:        return <Chip label={action} size="small" />;
  }
}

export default function ScenarioDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [scenario, setScenario] = useState<ScenarioDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  // Inline name editing
  const [editingName, setEditingName] = useState(false);
  const [draftName, setDraftName] = useState('');

  // Inline modify-amount editing
  const [editingItemId, setEditingItemId] = useState<number | null>(null);
  const [draftAmount, setDraftAmount] = useState('');

  // Delete confirmation
  const [showDelete, setShowDelete] = useState(false);

  const fetchScenario = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    try {
      const data = await getScenario(Number(id));
      setScenario(data);
    } catch (err) {
      console.error('Failed to fetch scenario:', err);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => { fetchScenario(); }, [fetchScenario]);

  useEffect(() => {
    if (scenario) document.title = `${scenario.name} — HELM`;
  }, [scenario]);

  // --- Actions ---

  const handleToggle = async (item: ScenarioItemDetail) => {
    if (!scenario) return;
    try {
      await toggleScenarioItem(scenario.id, item.id);
      await fetchScenario();
    } catch (err) {
      console.error('Failed to toggle item:', err);
    }
  };

  const handleSaveName = async () => {
    if (!scenario || !draftName.trim()) return;
    try {
      await updateScenario(scenario.id, { name: draftName.trim() });
      setEditingName(false);
      await fetchScenario();
    } catch (err) {
      console.error('Failed to update name:', err);
    }
  };

  const handleSaveAmount = async (item: ScenarioItemDetail) => {
    if (!scenario) return;
    const amount = parseFloat(draftAmount);
    if (isNaN(amount)) return;
    try {
      await updateScenarioItem(scenario.id, item.id, {
        action: 'MODIFY',
        modifiedAmount: amount,
      });
      setEditingItemId(null);
      await fetchScenario();
    } catch (err) {
      console.error('Failed to update item:', err);
    }
  };

  const handleDelete = async () => {
    if (!scenario) return;
    try {
      await deleteScenario(scenario.id);
      navigate('/scenarios');
    } catch (err) {
      console.error('Failed to delete scenario:', err);
    }
  };

  // --- Derived data ---

  const effectiveAmount = (item: ScenarioItemDetail) =>
    item.action === 'MODIFY' && item.modifiedAmount != null
      ? item.modifiedAmount
      : item.investment.requestedAmount;

  const filtered = useMemo(() => {
    if (!scenario) return [];
    let items = [...scenario.items];
    if (search) {
      const q = search.toLowerCase();
      items = items.filter(
        (it) =>
          it.investment.arNumber.toLowerCase().includes(q) ||
          it.investment.title.toLowerCase().includes(q) ||
          it.investment.category.toLowerCase().includes(q) ||
          (it.investment.segment?.name || '').toLowerCase().includes(q),
      );
    }
    items.sort((a, b) => effectiveAmount(b) - effectiveAmount(a));
    return items;
  }, [scenario, search]);

  const includedTotal = useMemo(() => {
    if (!scenario) return 0;
    return scenario.items
      .filter((it) => it.action !== 'EXCLUDE')
      .reduce((sum, it) => sum + effectiveAmount(it), 0);
  }, [scenario]);

  // --- Render ---

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
        <CircularProgress />
      </Box>
    );
  }

  if (!scenario) {
    return (
      <Box sx={{ py: 4 }}>
        <Typography color="error">Scenario not found.</Typography>
        <Button startIcon={<ArrowBackIcon />} onClick={() => navigate('/scenarios')} sx={{ mt: 2 }}>
          Back to Scenarios
        </Button>
      </Box>
    );
  }

  const maxSegment = Math.max(
    ...scenario.segmentBreakdown.map((s) => s.included + s.excluded),
    1,
  );

  return (
    <Box>
      {/* Header */}
      <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between', mb: 3 }}>
        <Stack direction="row" sx={{ alignItems: 'center' }} spacing={2}>
          <Button startIcon={<ArrowBackIcon />} onClick={() => navigate('/scenarios')}>
            Back
          </Button>

          {editingName ? (
            <Stack direction="row" sx={{ alignItems: 'center' }} spacing={1}>
              <TextField
                size="small"
                value={draftName}
                onChange={(e) => setDraftName(e.target.value)}
                autoFocus
              />
              <IconButton size="small" color="primary" aria-label="Save name" onClick={handleSaveName}>
                <CheckIcon />
              </IconButton>
              <IconButton size="small" aria-label="Cancel editing" onClick={() => setEditingName(false)}>
                <CloseIcon />
              </IconButton>
            </Stack>
          ) : (
            <Stack direction="row" sx={{ alignItems: 'center' }} spacing={1}>
              <Typography variant="h5" sx={{ fontWeight: 700 }}>{scenario.name}</Typography>
              <Chip label={`FY ${scenario.fiscalYear}`} size="small" color="primary" variant="outlined" />
              <IconButton
                size="small"
                aria-label="Edit scenario name"
                onClick={() => { setDraftName(scenario.name); setEditingName(true); }}
              >
                <EditIcon fontSize="small" />
              </IconButton>
            </Stack>
          )}
        </Stack>

        <Button
          variant="outlined"
          color="error"
          startIcon={<DeleteIcon />}
          onClick={() => setShowDelete(true)}
        >
          Delete
        </Button>
      </Stack>

      {scenario.description && (
        <Typography color="text.secondary" sx={{ mb: 3 }}>{scenario.description}</Typography>
      )}

      {/* KPI Cards */}
      <Stack direction="row" spacing={2} sx={{ mb: 4 }}>
        <Card sx={{ flex: 1 }}>
          <CardContent>
            <Typography variant="body2" color="text.secondary">Total Included</Typography>
            <Typography variant="h5" sx={{ fontWeight: 700, color: 'success.main' }}>
              {formatCurrency(scenario.totalIncluded)}
            </Typography>
          </CardContent>
        </Card>
        <Card sx={{ flex: 1 }}>
          <CardContent>
            <Typography variant="body2" color="text.secondary">Total Excluded</Typography>
            <Typography variant="h5" sx={{ fontWeight: 700, color: 'error.main' }}>
              {formatCurrency(scenario.totalExcluded)}
            </Typography>
          </CardContent>
        </Card>
        <Card sx={{ flex: 1 }}>
          <CardContent>
            <Typography variant="body2" color="text.secondary">Investment Count</Typography>
            <Typography variant="h5" sx={{ fontWeight: 700 }}>{scenario.itemCount}</Typography>
          </CardContent>
        </Card>
      </Stack>

      {/* Segment Breakdown */}
      <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>Segment Breakdown</Typography>
      <TableContainer component={Paper} sx={{ mb: 4 }}>
        <Table size="small" aria-label="Segment breakdown">
          <TableHead>
            <TableRow sx={{ backgroundColor: '#F8FAFC' }}>
              <TableCell>Segment</TableCell>
              <TableCell align="right">Included ($)</TableCell>
              <TableCell align="right">Excluded ($)</TableCell>
              <TableCell align="right"># In</TableCell>
              <TableCell align="right"># Ex</TableCell>
              <TableCell sx={{ minWidth: 200 }}>Distribution</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {scenario.segmentBreakdown.map((seg) => {
              const total = seg.included + seg.excluded;
              const inPct = total > 0 ? (seg.included / maxSegment) * 100 : 0;
              const exPct = total > 0 ? (seg.excluded / maxSegment) * 100 : 0;
              return (
                <TableRow key={seg.segment}>
                  <TableCell>{seg.segment}</TableCell>
                  <TableCell align="right" sx={{ fontFamily: 'monospace' }}>{formatCurrency(seg.included)}</TableCell>
                  <TableCell align="right" sx={{ fontFamily: 'monospace' }}>{formatCurrency(seg.excluded)}</TableCell>
                  <TableCell align="right">{seg.countIn}</TableCell>
                  <TableCell align="right">{seg.countEx}</TableCell>
                  <TableCell>
                    <Stack direction="row" spacing={0} sx={{ width: '100%' }}>
                      <Box sx={{ width: `${inPct}%`, bgcolor: 'success.main', height: 12, borderRadius: '4px 0 0 4px' }} />
                      <Box sx={{ width: `${exPct}%`, bgcolor: 'error.main', height: 12, borderRadius: '0 4px 4px 0' }} />
                    </Stack>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </TableContainer>

      {/* Investment List */}
      <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
        <Typography variant="h6" sx={{ fontWeight: 600 }}>Investments</Typography>
        <TextField
          size="small"
          placeholder="Search investments…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          slotProps={{
            input: {
              startAdornment: (
                <InputAdornment position="start"><SearchIcon fontSize="small" /></InputAdornment>
              ),
            },
          }}
          sx={{ width: 300 }}
        />
      </Stack>

      <TableContainer component={Paper} sx={{ mb: 2 }}>
        <Table size="small" aria-label="Scenario investments">
          <TableHead>
            <TableRow sx={{ backgroundColor: '#F8FAFC' }}>
              <TableCell padding="checkbox">Include</TableCell>
              <TableCell>AR#</TableCell>
              <TableCell>Title</TableCell>
              <TableCell>Category</TableCell>
              <TableCell>Segment</TableCell>
              <TableCell align="right">Original Amount</TableCell>
              <TableCell align="right">Effective Amount</TableCell>
              <TableCell>Status</TableCell>
              <TableCell>Notes</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {filtered.map((item) => (
              <TableRow key={item.id} hover>
                <TableCell padding="checkbox">
                  <Switch
                    checked={item.action !== 'EXCLUDE'}
                    onChange={() => handleToggle(item)}
                    size="small"
                  />
                </TableCell>
                <TableCell>
                  <Typography
                    component="span"
                    sx={{ cursor: 'pointer', color: 'primary.main', '&:hover': { textDecoration: 'underline' } }}
                    onClick={() => navigate(`/investments/${item.investment.id}`)}
                  >
                    {item.investment.arNumber}
                  </Typography>
                </TableCell>
                <TableCell sx={{ maxWidth: 260, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  <Tooltip title={item.investment.title}>
                    <span>{item.investment.title}</span>
                  </Tooltip>
                </TableCell>
                <TableCell>{formatCategory(item.investment.category)}</TableCell>
                <TableCell>{item.investment.segment?.name ?? '—'}</TableCell>
                <TableCell align="right">{formatCurrency(item.investment.requestedAmount)}</TableCell>
                <TableCell align="right">
                  {editingItemId === item.id ? (
                    <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'flex-end' }} spacing={0.5}>
                      <TextField
                        size="small"
                        type="number"
                        value={draftAmount}
                        onChange={(e) => setDraftAmount(e.target.value)}
                        sx={{ width: 120 }}
                        autoFocus
                      />
                      <IconButton size="small" color="primary" aria-label="Save amount" onClick={() => handleSaveAmount(item)}>
                        <CheckIcon fontSize="small" />
                      </IconButton>
                      <IconButton size="small" aria-label="Cancel editing" onClick={() => setEditingItemId(null)}>
                        <CloseIcon fontSize="small" />
                      </IconButton>
                    </Stack>
                  ) : (
                    <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'flex-end' }} spacing={0.5}>
                      <span>{formatCurrency(effectiveAmount(item))}</span>
                      {item.action !== 'EXCLUDE' && (
                        <IconButton
                          size="small"
                          aria-label="Edit amount"
                          onClick={() => {
                            setDraftAmount(String(effectiveAmount(item)));
                          }}
                        >
                          <EditIcon sx={{ fontSize: 14 }} />
                        </IconButton>
                      )}
                    </Stack>
                  )}
                </TableCell>
                <TableCell>{actionChip(item.action)}</TableCell>
                <TableCell sx={{ maxWidth: 180, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {item.notes || '—'}
                </TableCell>
              </TableRow>
            ))}
            {filtered.length === 0 && (
              <TableRow>
                <TableCell colSpan={9} align="center">
                  <Typography color="text.secondary" sx={{ py: 2 }}>No investments found.</Typography>
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </TableContainer>

      {/* Summary footer */}
      <Paper sx={{ p: 2, display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: 2 }}>
        <Typography variant="body2" color="text.secondary">Running Included Total:</Typography>
        <Typography variant="h6" sx={{ fontWeight: 700, color: 'success.main' }}>{formatCurrency(includedTotal)}</Typography>
      </Paper>

      {/* Delete Dialog */}
      <Dialog open={showDelete} onClose={() => setShowDelete(false)}>
        <DialogTitle>Delete Scenario</DialogTitle>
        <DialogContent>
          <DialogContentText>
            Are you sure you want to delete &ldquo;{scenario.name}&rdquo;? This action cannot be undone.
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setShowDelete(false)}>Cancel</Button>
          <Button color="error" variant="contained" onClick={handleDelete}>Delete</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
