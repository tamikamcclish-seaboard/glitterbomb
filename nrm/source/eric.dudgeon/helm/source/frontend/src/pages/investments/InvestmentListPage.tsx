import { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Box, Typography, Button, TextField, Select, MenuItem, FormControl,
  InputLabel, Table, TableBody, TableCell, TableContainer, TableHead,
  TableRow, Paper, Chip, TablePagination, InputAdornment, Stack,
  TableSortLabel, IconButton, Tooltip, Dialog, DialogTitle, DialogContent,
  DialogActions, Menu, ListItemButton, ListItemText, Divider, ListItemIcon,
  Skeleton,
  Alert,
  Snackbar,
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import AddIcon from '@mui/icons-material/Add';
import FilterListIcon from '@mui/icons-material/FilterList';
import BookmarkIcon from '@mui/icons-material/Bookmark';
import StarIcon from '@mui/icons-material/Star';
import StarBorderIcon from '@mui/icons-material/StarBorder';
import DeleteIcon from '@mui/icons-material/Delete';
import { getInvestments, type InvestmentSummary, type InvestmentFilters } from '../../api/investments';
import { getUserViews, createUserView, deleteUserView, setDefaultView, type UserView } from '../../api/userViews';
import { statusColors } from '../../theme/statusColors';

const STATUSES = ['unsubmitted', 'pending', 'approved', 'denied', 'remanded', 'closed', 'invalidated'];
const CATEGORIES = ['compliance', 'equity_contribution', 'expansion', 'it', 'profit_improvement', 'replacement', 'unbudgeted_idea'];

const formatCurrency = (val: number | null) =>
  val != null ? `$${val.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}` : '—';

const formatCategory = (cat: string) =>
  cat.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());

export default function InvestmentListPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const [investments, setInvestments] = useState<InvestmentSummary[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filters from URL params
  const page = parseInt(searchParams.get('page') || '1');
  const pageSize = parseInt(searchParams.get('pageSize') || '20');
  const status = searchParams.get('status') || '';
  const category = searchParams.get('category') || '';
  const fiscalYear = searchParams.get('fiscalYear') || '';
  const search = searchParams.get('search') || '';
  const sortBy = searchParams.get('sortBy') || 'createdAt';
  const sortDir = (searchParams.get('sortDir') || 'desc') as 'asc' | 'desc';

  const [showFilters, setShowFilters] = useState(!!status || !!category || !!fiscalYear);
  const [snackbar, setSnackbar] = useState<{ open: boolean; message: string; severity: 'success' | 'error' }>({ open: false, message: '', severity: 'success' });

  // Saved views state
  const [views, setViews] = useState<UserView[]>([]);
  const [viewMenuAnchor, setViewMenuAnchor] = useState<null | HTMLElement>(null);
  const [saveDialogOpen, setSaveDialogOpen] = useState(false);
  const [viewName, setViewName] = useState('');
  const defaultApplied = useRef(false);

  useEffect(() => { document.title = 'Investments — HELM'; }, []);

  // Load saved views on mount
  useEffect(() => {
    getUserViews().then(setViews).catch(() => {});
  }, []);

  // Apply default view if no URL params on initial load
  useEffect(() => {
    if (defaultApplied.current) return;
    defaultApplied.current = true;
    const hasParams = searchParams.has('status') || searchParams.has('category') ||
      searchParams.has('fiscalYear') || searchParams.has('search') ||
      searchParams.has('sortBy') || searchParams.has('sortDir');
    if (hasParams) return;
    const defaultView = views.find((v) => v.isDefault);
    if (defaultView) {
      applyView(defaultView);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [views]);

  const applyView = (view: UserView) => {
    const params = new URLSearchParams();
    const f = view.filters;
    if (f.status) params.set('status', f.status);
    if (f.category) params.set('category', f.category);
    if (f.fiscalYear) params.set('fiscalYear', f.fiscalYear);
    if (f.search) params.set('search', f.search);
    if (f.sortBy) params.set('sortBy', f.sortBy);
    if (f.sortDir) params.set('sortDir', f.sortDir);
    params.set('page', '1');
    setSearchParams(params);
    setViewMenuAnchor(null);
  };

  const handleSaveView = async () => {
    if (!viewName.trim()) return;
    const currentFilters: Record<string, string> = {};
    if (status) currentFilters.status = status;
    if (category) currentFilters.category = category;
    if (fiscalYear) currentFilters.fiscalYear = fiscalYear;
    if (search) currentFilters.search = search;
    if (sortBy && sortBy !== 'createdAt') currentFilters.sortBy = sortBy;
    if (sortDir && sortDir !== 'desc') currentFilters.sortDir = sortDir;
    try {
      await createUserView(viewName.trim(), currentFilters);
      const updated = await getUserViews();
      setViews(updated);
      setSaveDialogOpen(false);
      setViewName('');
      setSnackbar({ open: true, message: 'View saved', severity: 'success' });
    } catch (err) {
      setSnackbar({ open: true, message: 'Failed to save view', severity: 'error' });
      console.error('Failed to save view:', err);
    }
  };

  const handleDeleteView = async (id: number, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await deleteUserView(id);
      setViews((prev) => prev.filter((v) => v.id !== id));
      setSnackbar({ open: true, message: 'View deleted', severity: 'success' });
    } catch (err) {
      setSnackbar({ open: true, message: 'Failed to delete view', severity: 'error' });
      console.error('Failed to delete view:', err);
    }
  };

  const handleToggleDefault = async (id: number, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await setDefaultView(id);
      const updated = await getUserViews();
      setViews(updated);
    } catch (err) {
      console.error('Failed to set default view:', err);
    }
  };

  const updateParam = useCallback((key: string, value: string) => {
    const params = new URLSearchParams(searchParams);
    if (value) {
      params.set(key, value);
    } else {
      params.delete(key);
    }
    if (key !== 'page') params.set('page', '1'); // reset page on filter change
    setSearchParams(params);
  }, [searchParams, setSearchParams]);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const filters: InvestmentFilters = {
        page, pageSize, sortBy, sortDir,
        ...(status && { status }),
        ...(category && { category }),
        ...(fiscalYear && { fiscalYear: parseInt(fiscalYear) }),
        ...(search && { search }),
      };
      const result = await getInvestments(filters);
      setInvestments(result.data);
      setTotal(result.total);
      setError(null);
    } catch (err) {
      setError('Failed to load investments. Please try again.');
      console.error('Failed to fetch investments:', err);
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, status, category, fiscalYear, search, sortBy, sortDir]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const handleSort = (field: string) => {
    const params = new URLSearchParams(searchParams);
    if (sortBy === field) {
      params.set('sortDir', sortDir === 'asc' ? 'desc' : 'asc');
    } else {
      params.set('sortBy', field);
      params.set('sortDir', 'desc');
    }
    setSearchParams(params);
  };

  const SortHeader = ({ field, label }: { field: string; label: string }) => (
    <TableSortLabel active={sortBy === field} direction={sortBy === field ? sortDir : 'asc'} onClick={() => handleSort(field)}>
      {label}
    </TableSortLabel>
  );

  return (
    <Box>
      {/* Header */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h4">Investments</Typography>
        <Button variant="contained" startIcon={<AddIcon />} onClick={() => navigate('/investments/new')}>
          New Investment
        </Button>
      </Box>

      {/* Search + Filter Toggle */}
      <Stack direction="row" spacing={2} sx={{ mb: 2 }}>
        <TextField
          size="small"
          placeholder="Search by title or AR number..."
          value={search}
          onChange={(e) => updateParam('search', e.target.value)}
          sx={{ minWidth: 300 }}
          slotProps={{
            input: {
              startAdornment: <InputAdornment position="start"><SearchIcon /></InputAdornment>,
            },
          }}
        />
        <Tooltip title="Toggle filters">
          <IconButton onClick={() => setShowFilters(!showFilters)} aria-label="Toggle filters" color={showFilters ? 'primary' : 'default'}>
            <FilterListIcon />
          </IconButton>
        </Tooltip>
        <Button
          size="small"
          variant="outlined"
          startIcon={<BookmarkIcon />}
          onClick={(e) => setViewMenuAnchor(e.currentTarget)}
        >
          Views
        </Button>
        <Menu
          anchorEl={viewMenuAnchor}
          open={Boolean(viewMenuAnchor)}
          onClose={() => setViewMenuAnchor(null)}
        >
          {views.map((v) => (
            <ListItemButton key={v.id} onClick={() => applyView(v)}>
              <ListItemIcon sx={{ minWidth: 32 }}>
                <IconButton size="small" aria-label={v.isDefault ? 'Unset default view' : 'Set as default view'} onClick={(e) => handleToggleDefault(v.id, e)}>
                  {v.isDefault ? <StarIcon fontSize="small" color="warning" /> : <StarBorderIcon fontSize="small" />}
                </IconButton>
              </ListItemIcon>
              <ListItemText primary={v.name} />
              <IconButton size="small" edge="end" aria-label="Delete view" onClick={(e) => handleDeleteView(v.id, e)}>
                <DeleteIcon fontSize="small" />
              </IconButton>
            </ListItemButton>
          ))}
          {views.length > 0 && <Divider />}
          <ListItemButton onClick={() => { setViewMenuAnchor(null); setSaveDialogOpen(true); }}>
            <ListItemText primary="Save Current View" />
          </ListItemButton>
        </Menu>
      </Stack>

      {error && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError(null)}>{error}</Alert>}

      {/* Filters Row */}
      {showFilters && (
        <Stack direction="row" spacing={2} sx={{ mb: 2 }}>
          <FormControl size="small" sx={{ minWidth: 150 }}>
            <InputLabel>Status</InputLabel>
            <Select value={status} label="Status" onChange={(e) => updateParam('status', e.target.value)}>
              <MenuItem value="">All</MenuItem>
              {STATUSES.map(s => <MenuItem key={s} value={s}>{statusColors[s]?.label || s}</MenuItem>)}
            </Select>
          </FormControl>
          <FormControl size="small" sx={{ minWidth: 180 }}>
            <InputLabel>Category</InputLabel>
            <Select value={category} label="Category" onChange={(e) => updateParam('category', e.target.value)}>
              <MenuItem value="">All</MenuItem>
              {CATEGORIES.map(c => <MenuItem key={c} value={c}>{formatCategory(c)}</MenuItem>)}
            </Select>
          </FormControl>
          <TextField
            size="small"
            label="Fiscal Year"
            type="number"
            value={fiscalYear}
            onChange={(e) => updateParam('fiscalYear', e.target.value)}
            sx={{ width: 120 }}
          />
        </Stack>
      )}

      {/* Data Table */}
      <TableContainer component={Paper} elevation={0} sx={{ border: '1px solid', borderColor: 'divider' }}>
        <Table size="small" aria-label="Investments list">
          <TableHead>
            <TableRow sx={{ backgroundColor: '#F8FAFC' }}>
              <TableCell><SortHeader field="arNumber" label="AR #" /></TableCell>
              <TableCell><SortHeader field="title" label="Title" /></TableCell>
              <TableCell><SortHeader field="status" label="Status" /></TableCell>
              <TableCell><SortHeader field="category" label="Category" /></TableCell>
              <TableCell>Organization</TableCell>
              <TableCell align="right"><SortHeader field="requestedAmount" label="Requested" /></TableCell>
              <TableCell align="right"><SortHeader field="approvedAmount" label="Approved" /></TableCell>
              <TableCell align="right"><SortHeader field="spentAmount" label="Spent" /></TableCell>
              <TableCell><SortHeader field="fiscalYear" label="FY" /></TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {loading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <TableRow key={i}>
                  {Array.from({ length: 9 }).map((_, j) => (
                    <TableCell key={j}><Skeleton variant="text" /></TableCell>
                  ))}
                </TableRow>
              ))
            ) : investments.length === 0 ? (
              <TableRow><TableCell colSpan={9} align="center" sx={{ py: 4, color: 'text.secondary' }}>No investments found</TableCell></TableRow>
            ) : (
              investments.map((inv) => {
                const sc = statusColors[inv.status] || { bg: '#F3F4F6', text: '#6B7280', label: inv.status };
                return (
                  <TableRow
                    key={inv.id}
                    hover
                    sx={{ cursor: 'pointer' }}
                    onClick={() => navigate(`/investments/${inv.id}`)}
                  >
                    <TableCell sx={{ fontWeight: 600, fontFamily: 'monospace' }}>{inv.arNumber}</TableCell>
                    <TableCell sx={{ maxWidth: 280, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {inv.title}
                    </TableCell>
                    <TableCell>
                      <Chip label={sc.label} size="small" sx={{ bgcolor: sc.bg, color: sc.text, fontWeight: 600, fontSize: 11 }} />
                    </TableCell>
                    <TableCell sx={{ fontSize: 12 }}>{formatCategory(inv.category)}</TableCell>
                    <TableCell sx={{ fontSize: 12 }}>{inv.segment?.name || '—'}</TableCell>
                    <TableCell align="right" sx={{ fontFamily: 'monospace' }}>{formatCurrency(inv.requestedAmount)}</TableCell>
                    <TableCell align="right" sx={{ fontFamily: 'monospace' }}>{formatCurrency(inv.approvedAmount)}</TableCell>
                    <TableCell align="right" sx={{ fontFamily: 'monospace' }}>{formatCurrency(inv.spentAmount)}</TableCell>
                    <TableCell>{inv.fiscalYear}</TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </TableContainer>

      {/* Pagination */}
      <TablePagination
        component="div"
        count={total}
        page={page - 1}
        onPageChange={(_, newPage) => updateParam('page', String(newPage + 1))}
        rowsPerPage={pageSize}
        onRowsPerPageChange={(e) => { updateParam('pageSize', e.target.value); updateParam('page', '1'); }}
        rowsPerPageOptions={[10, 20, 50, 100]}
      />

      {/* Save View Dialog */}
      <Dialog open={saveDialogOpen} onClose={() => setSaveDialogOpen(false)} maxWidth="xs" fullWidth>
        <DialogTitle>Save Current View</DialogTitle>
        <DialogContent>
          <TextField
            autoFocus
            margin="dense"
            label="View Name"
            fullWidth
            value={viewName}
            onChange={(e) => setViewName(e.target.value)}
            slotProps={{ htmlInput: { maxLength: 100 } }}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setSaveDialogOpen(false)}>Cancel</Button>
          <Button variant="contained" onClick={handleSaveView} disabled={!viewName.trim()}>Save</Button>
        </DialogActions>
      </Dialog>

      <Snackbar
        open={snackbar.open}
        autoHideDuration={4000}
        onClose={() => setSnackbar(s => ({ ...s, open: false }))}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert onClose={() => setSnackbar(s => ({ ...s, open: false }))} severity={snackbar.severity} variant="filled">
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Box>
  );
}
