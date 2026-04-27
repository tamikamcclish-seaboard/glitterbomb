// src/screens/NewOrderScreen.tsx
// Order entry: catalog with qty inputs + real-time KG→LBS conversion.
// Actions: Complete Order (saves to completed) | Save as Draft | Cancel

import { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box, Typography, Card, CardContent, Button, Grid, Alert,
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Paper,
  Checkbox, TextField, Chip, Tooltip, Dialog, DialogTitle, DialogActions,
  FormControl, InputLabel, Select, MenuItem,
} from '@mui/material';
import type { SelectChangeEvent } from '@mui/material';
import CancelIcon from '@mui/icons-material/Cancel';
import SaveIcon from '@mui/icons-material/Save';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import TuneIcon from '@mui/icons-material/Tune';
import UploadFileIcon from '@mui/icons-material/UploadFile';
import { usePrecision } from '../context/PrecisionContext';
import { useOrders } from '../context/OrdersContext';
import PrecisionSelector from '../components/PrecisionSelector';
import { convertKgToLbs, formatLbs, formatKg, validateWeight, precisionLabel, KG_TO_LBS } from '../utils/conversionEngine';
import { CATALOG } from '../data/catalog';
import { CUSTOMERS, DEFAULT_CUSTOMER } from '../data/customers';
import { logConversion } from '../services/auditService';
import { parseEdi850 } from '../services/ediImportService';
import type { OrderLine } from '../types';

type QtyMap = Record<string, string>;

export default function NewOrderScreen() {
  const { precision, setPrecision } = usePrecision();
  const navigate = useNavigate();
  const { addOrder } = useOrders();
  const [selectedCustomer, setSelectedCustomer] = useState(DEFAULT_CUSTOMER);
  const [qtys, setQtys] = useState<QtyMap>({});
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [error, setError] = useState('');
  const [cancelOpen, setCancelOpen] = useState(false);
  const [importBanner, setImportBanner] = useState<{ severity: 'success' | 'warning' | 'error'; message: string } | null>(null);
  const ediFileRef = useRef<HTMLInputElement>(null);
  const today = new Date().toISOString().slice(0, 10);

  const handleCustomerChange = (e: SelectChangeEvent) => {
    const cust = CUSTOMERS.find(c => c.id === e.target.value)!;
    setSelectedCustomer(cust);
    setPrecision(cust.defaultPrecision);
  };

  const handleEdiFileSelected = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!ediFileRef.current) return;
    ediFileRef.current.value = ''; // reset so same file can be re-imported
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const raw = ev.target?.result as string;
      const validIds = CATALOG.map(i => i.id);
      const result = parseEdi850(raw, validIds);
      if (result.lines.length === 0) {
        setImportBanner({ severity: 'error', message: `No matching items found in file. ${result.warnings.join(' ')} ${result.skipped.length ? `Unknown items: ${result.skipped.join(', ')}.` : ''}`.trim() });
        return;
      }
      // Apply parsed lines to form state
      const newQtys: QtyMap = {};
      const newSelected = new Set<string>();
      for (const line of result.lines) {
        newQtys[line.itemId] = String(line.qty);
        newSelected.add(line.itemId);
      }
      setQtys(q => ({ ...q, ...newQtys }));
      setSelected(prev => new Set([...prev, ...newSelected]));
      const precisionMismatch = precision !== selectedCustomer.defaultPrecision;
      const parts: string[] = [`Imported ${result.lines.length} line${result.lines.length !== 1 ? 's' : ''} from ${file.name}.`];
      if (result.poNumber) parts.push(`PO #${result.poNumber}.`);
      if (result.skipped.length) parts.push(`Unrecognized items skipped: ${result.skipped.join(', ')}.`);
      if (result.warnings.length) parts.push(result.warnings.join(' '));
      if (precisionMismatch) parts.push(`⚠️ Precision does not match ${selectedCustomer.name}'s normal setting — please review and confirm before processing this order.`);
      const hasIssues = result.skipped.length > 0 || result.warnings.length > 0 || precisionMismatch;
      setImportBanner({ severity: hasIssues ? 'warning' : 'success', message: parts.join(' ') });
      setError('');
    };
    reader.onerror = () => setImportBanner({ severity: 'error', message: 'Could not read the selected file.' });
    reader.readAsText(file);
  };

  const toggle = (id: string) => {
    setSelected(prev => {
      const next = new Set(prev);
      if (next.has(id)) { next.delete(id); }
      else { next.add(id); if (!qtys[id]) setQtys(q => ({ ...q, [id]: '1' })); }
      return next;
    });
  };

  const updateQty = (id: string, val: string) => {
    setQtys(q => ({ ...q, [id]: val }));
    if (val && Number(val) > 0) {
      setSelected(prev => new Set([...prev, id]));
    }
  };

  const getExtLbs = (itemId: string) => {
    const item = CATALOG.find(i => i.id === itemId)!;
    const qty = Number(qtys[itemId]);
    if (!selected.has(itemId) || !qty || qty <= 0) return '—';
    return formatLbs(convertKgToLbs(item.unitWeightKg) * qty, precision);
  };

  const getExtKg = (itemId: string) => {
    const item = CATALOG.find(i => i.id === itemId)!;
    const qty = Number(qtys[itemId]);
    if (!selected.has(itemId) || !qty || qty <= 0) return '—';
    return formatKg(item.unitWeightKg * qty);
  };

  const getExtUsd = (itemId: string) => {
    const item = CATALOG.find(i => i.id === itemId)!;
    const qty = Number(qtys[itemId]);
    if (!selected.has(itemId) || !qty || qty <= 0) return '—';
    const extLbs = convertKgToLbs(item.unitWeightKg) * qty;
    const value = (extLbs / 100) * item.pricePerCwt;
    return '$' + value.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  };

  const buildLines = (): OrderLine[] | null => {
    const lines: OrderLine[] = [];
    for (const item of CATALOG) {
      if (!selected.has(item.id)) continue;
      const qty = Number(qtys[item.id]);
      if (!qty || qty <= 0) continue;
      lines.push({ item, qty });
      logConversion(item.id, item.unitWeightKg * qty, convertKgToLbs(item.unitWeightKg) * qty, precision);
    }
    if (lines.length === 0) {
      setError('Please select at least one item and enter a valid quantity.');
      return null;
    }
    setError('');
    return lines;
  };

  const handleComplete = () => {
    const lines = buildLines();
    if (!lines) return;
    const order = addOrder({
      customer: selectedCustomer.name,
      orderDate: today,
      lines,
      precision,
      status: 'completed',
    });
    navigate(`/review/${order.id}`);
  };

  const handleDraft = () => {
    const lines = buildLines();
    if (!lines) return;
    addOrder({
      customer: selectedCustomer.name,
      orderDate: today,
      lines,
      precision,
      status: 'draft',
    });
    navigate('/drafts');
  };

  return (
    <Box>
      <Box sx={{ mb: 4 }}>
        <Typography variant="caption" color="text.secondary">Home / New Order</Typography>
        <Typography variant="h4" fontWeight={900}>New Order</Typography>
        <Typography color="text.secondary">
          Enter quantities for {selectedCustomer.name} — weights entered in KG, converted to LBS automatically.
        </Typography>
      </Box>

      {/* Order header */}
      <Card sx={{ mb: 2.5 }}>
        <CardContent>
          <Grid container spacing={2} alignItems="center">
            <Grid item xs={12} sm={5}>
              <FormControl fullWidth size="small">
                <InputLabel id="customer-select-label">Customer</InputLabel>
                <Select
                  labelId="customer-select-label"
                  value={selectedCustomer.id}
                  label="Customer"
                  onChange={handleCustomerChange}
                >
                  {CUSTOMERS.map(c => (
                    <MenuItem key={c.id} value={c.id}>{c.name}</MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={12} sm={4}>
              <Typography variant="caption" fontWeight={700} textTransform="uppercase" letterSpacing={0.5} color="text.secondary">Order Date</Typography>
              <Typography fontWeight={700} mt={0.5}>{today}</Typography>
            </Grid>
            <Grid item xs={12} sm={3} sx={{ display: 'flex', alignItems: 'center' }}>
              <input
                ref={ediFileRef}
                type="file"
                accept=".edi,.x12,.txt"
                style={{ display: 'none' }}
                onChange={handleEdiFileSelected}
              />
              <Button
                variant="outlined"
                startIcon={<UploadFileIcon />}
                fullWidth
                onClick={() => ediFileRef.current?.click()}
              >
                Import EDI PO
              </Button>
            </Grid>
          </Grid>
        </CardContent>
      </Card>

      {importBanner && (
        <Alert severity={importBanner.severity} onClose={() => setImportBanner(null)} sx={{ mb: 2.5 }}>
          {importBanner.message}
        </Alert>
      )}

      {/* Precision */}
      <Card sx={{ mb: 2.5 }}>
        <CardContent>
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1.5, flexWrap: 'wrap', gap: 1 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <TuneIcon color="primary" fontSize="small" />
              <Typography variant="h6" fontWeight={700}>Decimal Precision</Typography>
            </Box>
            <Chip label={precisionLabel(precision)} color="primary" size="small" variant="outlined" />
          </Box>
          <PrecisionSelector />
          <Alert severity="info" icon={<InfoOutlinedIcon fontSize="small" />} sx={{ mt: 1.5, py: 0.5, fontSize: 13 }}>
            Precision applies to all LBS columns on screen, in exports, and in EDI files.
          </Alert>
        </CardContent>
      </Card>

      {/* Order line table */}
      <Card>
        <CardContent sx={{ pb: 1 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
            <Typography variant="h6" fontWeight={700}>Order Lines — Item Catalog</Typography>
            <Tooltip title={`LBS formula: kg × ${KG_TO_LBS}`} arrow>
              <InfoOutlinedIcon fontSize="small" color="action" sx={{ cursor: 'help' }} />
            </Tooltip>
          </Box>
          <TableContainer component={Paper} variant="outlined" sx={{ overflowX: 'auto' }}>
            <Table>
              <TableHead>
                <TableRow sx={{ bgcolor: '#02519B' }}>
                  <TableCell padding="checkbox" sx={{ color: 'white' }} />
                  {['Item #', 'Description', 'Qty', 'Unit KG', 'Unit LBS', 'Ext. KG', 'Ext. LBS', '$/cwt', 'Ext. $'].map(h => (
                    <TableCell key={h} sx={{ color: 'white', fontWeight: 700, fontSize: 12, whiteSpace: 'nowrap' }}>{h}</TableCell>
                  ))}
                </TableRow>
              </TableHead>
              <TableBody>
                {CATALOG.map(item => {
                  const isSelected = selected.has(item.id);
                  const qty = qtys[item.id] ?? '';
                  const qtyNum = Number(qty);
                  const hasQtyError = qty !== '' && (!validateWeight(qty) || qtyNum <= 0);
                  const unitLbs = formatLbs(convertKgToLbs(item.unitWeightKg), precision);

                  return (
                    <TableRow key={item.id} hover selected={isSelected}>
                      <TableCell padding="checkbox">
                        <Checkbox
                          checked={isSelected}
                          onChange={() => toggle(item.id)}
                          inputProps={{ 'aria-label': `Select ${item.description}` }}
                        />
                      </TableCell>
                      <TableCell><strong>{item.id}</strong></TableCell>
                      <TableCell>{item.description}</TableCell>
                      <TableCell>
                        <TextField
                          type="number"
                          value={qty}
                          onChange={e => updateQty(item.id, e.target.value)}
                          inputProps={{ min: 0, step: 1, 'aria-label': `Quantity for ${item.description}` }}
                          size="small"
                          sx={{ width: 80 }}
                          error={hasQtyError}
                          helperText={hasQtyError ? 'Invalid' : ''}
                        />
                      </TableCell>
                      <TableCell sx={{ fontFamily: 'monospace', color: 'text.secondary' }}>
                        {formatKg(item.unitWeightKg)}
                      </TableCell>
                      <TableCell sx={{ fontFamily: 'monospace', color: 'primary.main', fontWeight: 700 }}>
                        {unitLbs}
                      </TableCell>
                      <TableCell sx={{ fontFamily: 'monospace', color: 'text.secondary' }}>
                        {getExtKg(item.id)}
                      </TableCell>
                      <TableCell sx={{ fontFamily: 'monospace', color: 'primary.main', fontWeight: 700 }}>
                        {getExtLbs(item.id)}
                      </TableCell>
                      <TableCell sx={{ fontFamily: 'monospace', color: 'text.secondary' }}>
                        ${item.pricePerCwt.toFixed(2)}
                      </TableCell>
                      <TableCell sx={{ fontFamily: 'monospace', color: 'success.main', fontWeight: 700 }}>
                        {getExtUsd(item.id)}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </TableContainer>
        </CardContent>

        {error && (
          <Box sx={{ px: 2, pb: 1 }}>
            <Alert severity="error" onClose={() => setError('')}>{error}</Alert>
          </Box>
        )}

        <Box sx={{ px: 2, pb: 2, display: 'flex', justifyContent: 'flex-end', gap: 1.5, borderTop: '1px solid', borderColor: 'divider', pt: 2, flexWrap: 'wrap' }}>
          <Button variant="outlined" color="error" startIcon={<CancelIcon />} onClick={() => setCancelOpen(true)}>
            Cancel Order
          </Button>
          <Button variant="outlined" startIcon={<SaveIcon />} onClick={handleDraft}>
            Save as Draft
          </Button>
          <Button variant="contained" color="warning" startIcon={<CheckCircleIcon />} onClick={handleComplete}
            sx={{ bgcolor: '#F0682E', '&:hover': { bgcolor: '#d4531f' } }}>
            Complete Order
          </Button>
        </Box>
      </Card>

      {/* Cancel confirmation dialog */}
      <Dialog open={cancelOpen} onClose={() => setCancelOpen(false)}>
        <DialogTitle>Cancel this order?</DialogTitle>
        <DialogActions>
          <Button onClick={() => setCancelOpen(false)}>Keep Editing</Button>
          <Button color="error" variant="contained" onClick={() => navigate('/')}>Yes, Cancel</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
