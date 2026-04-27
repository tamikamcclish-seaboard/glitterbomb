import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box, Typography, Button, TextField, Paper, Table, TableBody,
  TableCell, TableContainer, TableHead, TableRow, Checkbox, Stack,
  InputAdornment, Alert, CircularProgress,
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import { getInvestments, type InvestmentSummary } from '../../api/investments';
import { createScenario } from '../../api/scenarios';

const formatCurrency = (val: number | null) =>
  val != null ? `$${val.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}` : '—';

const formatCategory = (cat: string) =>
  cat.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());

const currentYear = new Date().getFullYear();

export default function ScenarioCreatePage() {
  const navigate = useNavigate();

  useEffect(() => { document.title = 'New Scenario — HELM'; }, []);

  // Form fields
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [fiscalYear, setFiscalYear] = useState(currentYear);

  // Investments
  const [investments, setInvestments] = useState<InvestmentSummary[]>([]);
  const [loadingInvestments, setLoadingInvestments] = useState(false);
  const [excludedIds, setExcludedIds] = useState<Set<number>>(new Set());
  const [searchFilter, setSearchFilter] = useState('');

  // Submit state
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  // Fetch investments when fiscal year changes
  useEffect(() => {
    const fetchInvestments = async () => {
      setLoadingInvestments(true);
      setExcludedIds(new Set());
      try {
        const result = await getInvestments({ fiscalYear, pageSize: 500 });
        setInvestments(result.data);
      } catch (err) {
        console.error('Failed to fetch investments:', err);
        setInvestments([]);
      } finally {
        setLoadingInvestments(false);
      }
    };
    fetchInvestments();
  }, [fiscalYear]);

  // Filtered investments
  const filtered = useMemo(() => {
    if (!searchFilter) return investments;
    const q = searchFilter.toLowerCase();
    return investments.filter(
      (inv) =>
        inv.title.toLowerCase().includes(q) ||
        inv.arNumber.toLowerCase().includes(q) ||
        inv.category.toLowerCase().includes(q) ||
        (inv.segment?.name || '').toLowerCase().includes(q),
    );
  }, [investments, searchFilter]);

  // Toggle inclusion
  const toggleInvestment = (id: number) => {
    setExcludedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const toggleAll = () => {
    const filteredIds = filtered.map((inv) => inv.id);
    const allExcluded = filteredIds.every((id) => excludedIds.has(id));
    setExcludedIds((prev) => {
      const next = new Set(prev);
      filteredIds.forEach((id) => {
        if (allExcluded) {
          next.delete(id);
        } else {
          next.add(id);
        }
      });
      return next;
    });
  };

  // Summary stats
  const includedInvestments = investments.filter((inv) => !excludedIds.has(inv.id));
  const excludedInvestments = investments.filter((inv) => excludedIds.has(inv.id));
  const totalIncluded = includedInvestments.reduce((sum, inv) => sum + inv.requestedAmount, 0);
  const totalExcluded = excludedInvestments.reduce((sum, inv) => sum + inv.requestedAmount, 0);

  const handleSubmit = async () => {
    if (!name.trim()) {
      setError('Name is required');
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      const result = await createScenario({
        name: name.trim(),
        description: description.trim() || undefined,
        fiscalYear,
        excludeIds: excludedIds.size > 0 ? Array.from(excludedIds) : undefined,
      });
      navigate(`/scenarios/${result.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create scenario');
    } finally {
      setSubmitting(false);
    }
  };

  const allFilteredExcluded = filtered.length > 0 && filtered.every((inv) => excludedIds.has(inv.id));
  const someFilteredExcluded = filtered.some((inv) => excludedIds.has(inv.id));

  return (
    <Box>
      {/* Header */}
      <Box sx={{ display: 'flex', alignItems: 'center', mb: 3, gap: 2 }}>
        <Button startIcon={<ArrowBackIcon />} onClick={() => navigate('/scenarios')}>Back</Button>
        <Typography variant="h4">Create Scenario</Typography>
      </Box>

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      <Stack direction={{ xs: 'column', lg: 'row' }} spacing={3}>
        {/* Main content */}
        <Box sx={{ flex: 1 }}>
          {/* Form fields */}
          <Paper sx={{ p: 3, mb: 3, border: '1px solid', borderColor: 'divider' }} elevation={0}>
            <Stack spacing={2}>
              <TextField
                label="Scenario Name"
                required
                fullWidth
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
              <TextField
                label="Description"
                fullWidth
                multiline
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
              <TextField
                label="Fiscal Year"
                type="number"
                required
                value={fiscalYear}
                onChange={(e) => setFiscalYear(parseInt(e.target.value) || currentYear)}
                sx={{ width: 150 }}
              />
            </Stack>
          </Paper>

          {/* Investment Picker */}
          <Paper sx={{ border: '1px solid', borderColor: 'divider' }} elevation={0}>
            <Box sx={{ p: 2, borderBottom: '1px solid', borderColor: 'divider' }}>
              <Typography variant="h6" sx={{ mb: 1 }}>Select Investments</Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                All investments are included by default. Uncheck to exclude from this scenario.
              </Typography>
              <TextField
                size="small"
                placeholder="Filter investments..."
                value={searchFilter}
                onChange={(e) => setSearchFilter(e.target.value)}
                sx={{ minWidth: 300 }}
                slotProps={{
                  input: {
                    startAdornment: <InputAdornment position="start"><SearchIcon /></InputAdornment>,
                  },
                }}
              />
            </Box>

            {loadingInvestments ? (
              <Box sx={{ py: 4, textAlign: 'center' }}>
                <CircularProgress size={24} />
                <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>Loading investments...</Typography>
              </Box>
            ) : (
              <TableContainer sx={{ maxHeight: 500 }}>
                <Table size="small" stickyHeader aria-label="Investment selection">
                  <TableHead>
                    <TableRow>
                      <TableCell padding="checkbox">
                        <Checkbox
                          checked={filtered.length > 0 && !someFilteredExcluded}
                          indeterminate={someFilteredExcluded && !allFilteredExcluded}
                          onChange={toggleAll}
                        />
                      </TableCell>
                      <TableCell>AR #</TableCell>
                      <TableCell>Title</TableCell>
                      <TableCell>Category</TableCell>
                      <TableCell>Organization</TableCell>
                      <TableCell align="right">Amount</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {filtered.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={6} align="center" sx={{ py: 4, color: 'text.secondary' }}>
                          {investments.length === 0 ? 'No investments found for this fiscal year' : 'No matching investments'}
                        </TableCell>
                      </TableRow>
                    ) : (
                      filtered.map((inv) => (
                        <TableRow
                          key={inv.id}
                          hover
                          onClick={() => toggleInvestment(inv.id)}
                          sx={{ cursor: 'pointer' }}
                        >
                          <TableCell padding="checkbox">
                            <Checkbox checked={!excludedIds.has(inv.id)} />
                          </TableCell>
                          <TableCell sx={{ fontFamily: 'monospace', fontWeight: 600 }}>{inv.arNumber}</TableCell>
                          <TableCell sx={{ maxWidth: 250, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {inv.title}
                          </TableCell>
                          <TableCell sx={{ fontSize: 12 }}>{formatCategory(inv.category)}</TableCell>
                          <TableCell sx={{ fontSize: 12 }}>{inv.segment?.name || '—'}</TableCell>
                          <TableCell align="right" sx={{ fontFamily: 'monospace' }}>{formatCurrency(inv.requestedAmount)}</TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </TableContainer>
            )}
          </Paper>
        </Box>

        {/* Summary Sidebar */}
        <Paper sx={{ p: 3, border: '1px solid', borderColor: 'divider', width: { lg: 280 }, flexShrink: 0, alignSelf: 'flex-start', position: { lg: 'sticky' }, top: { lg: 80 } }} elevation={0}>
          <Typography variant="h6" sx={{ mb: 2 }}>Summary</Typography>

          <Box sx={{ mb: 2 }}>
            <Typography variant="caption" color="text.secondary">Included</Typography>
            <Typography variant="h5" sx={{ fontWeight: 700, fontFamily: 'monospace', color: 'success.main' }}>
              {formatCurrency(totalIncluded)}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {includedInvestments.length} investment{includedInvestments.length !== 1 ? 's' : ''}
            </Typography>
          </Box>

          <Box sx={{ mb: 3 }}>
            <Typography variant="caption" color="text.secondary">Excluded</Typography>
            <Typography variant="h5" sx={{ fontWeight: 700, fontFamily: 'monospace', color: 'error.main' }}>
              {formatCurrency(totalExcluded)}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {excludedInvestments.length} investment{excludedInvestments.length !== 1 ? 's' : ''}
            </Typography>
          </Box>

          <Button
            variant="contained"
            fullWidth
            size="large"
            onClick={handleSubmit}
            disabled={submitting || !name.trim()}
          >
            {submitting ? 'Creating...' : 'Create Scenario'}
          </Button>
        </Paper>
      </Stack>
    </Box>
  );
}
