// src/screens/OrderDetailScreen.tsx
// Shows full details for a single order (completed or draft).
// Completed: export + EDI buttons.  Draft: Complete + Delete buttons.

import { useParams, useNavigate } from 'react-router-dom';
import {
  Box, Typography, Card, CardContent, Button, Grid, Alert,
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
  TableFooter, Paper, Chip, Dialog, DialogTitle, DialogActions,
} from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import TableViewIcon from '@mui/icons-material/TableView';
import DescriptionIcon from '@mui/icons-material/Description';
import PictureAsPdfIcon from '@mui/icons-material/PictureAsPdf';
import CableIcon from '@mui/icons-material/Cable';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import DeleteIcon from '@mui/icons-material/Delete';
import { useState } from 'react';
import { usePrecision } from '../context/PrecisionContext';
import { useOrders, orderValueUsd } from '../context/OrdersContext';
import ConversionBadge from '../components/ConversionBadge';
import { convertKgToLbs, formatLbs, formatKg } from '../utils/conversionEngine';
import { exportToExcel, exportToWord, exportToPdf } from '../services/exportService';
import { useToast } from '../components/Toast';

export default function OrderDetailScreen() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { precision } = usePrecision();
  const { getOrder, updateStatus, deleteOrder } = useOrders();
  const { showToast } = useToast();
  const [deleteOpen, setDeleteOpen] = useState(false);

  const order = getOrder(id ?? '');

  if (!order) {
    return (
      <Box>
        <Typography variant="h4" fontWeight={900}>Order Not Found</Typography>
        <Alert severity="warning" sx={{ mt: 2 }}
          action={<Button size="small" color="inherit" onClick={() => navigate(-1)}>Go Back</Button>}
        >
          Order {id} could not be found.
        </Alert>
      </Box>
    );
  }

  const isDraft = order.status === 'draft';
  const backPath = isDraft ? '/drafts' : '/review';
  const backLabel = isDraft ? 'Draft Orders' : 'Order Review';

  const totalKg  = order.lines.reduce((s, l) => s + l.item.unitWeightKg * l.qty, 0);
  const totalLbs = order.lines.reduce((s, l) => s + convertKgToLbs(l.item.unitWeightKg) * l.qty, 0);
  const valueUsd = orderValueUsd(order);

  const handleExport = async (type: 'xlsx' | 'docx' | 'pdf') => {
    try {
      if (type === 'xlsx') await exportToExcel(order.lines, order.precision);
      if (type === 'docx') await exportToWord(order.lines, order.precision);
      if (type === 'pdf')  await exportToPdf(order.lines, order.precision);
      showToast(`${type.toUpperCase()} export generated successfully!`, 'success');
    } catch {
      showToast('Export failed.', 'error');
    }
  };

  const handleComplete = () => {
    updateStatus(order.id, 'completed');
    navigate(`/review/${order.id}`);
  };

  const handleDelete = () => {
    deleteOrder(order.id);
    navigate(backPath);
  };

  return (
    <Box>
      <Box sx={{ mb: 4 }}>
        <Typography variant="caption" color="text.secondary">
          Home / {backLabel} / {order.id}
        </Typography>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mt: 0.5 }}>
          <Typography variant="h4" fontWeight={900}>{order.id}</Typography>
          <Chip
            label={order.status === 'completed' ? 'Completed' : 'Draft'}
            color={order.status === 'completed' ? 'success' : 'warning'}
            size="small"
          />
        </Box>
        <Typography color="text.secondary">
          {isDraft ? 'Draft order — complete or delete below.' : 'Read-only completed order.'}
        </Typography>
      </Box>

      {/* Order meta */}
      <Card sx={{ mb: 2.5 }}>
        <CardContent>
          <Grid container spacing={3}>
            <Grid item xs={12} sm={3}>
              <Typography variant="caption" fontWeight={700} textTransform="uppercase" letterSpacing={0.5} color="text.secondary">Customer</Typography>
              <Typography fontWeight={700} mt={0.5}>{order.customer}</Typography>
            </Grid>
            <Grid item xs={12} sm={3}>
              <Typography variant="caption" fontWeight={700} textTransform="uppercase" letterSpacing={0.5} color="text.secondary">Order Date</Typography>
              <Typography fontWeight={700} mt={0.5}>{order.orderDate}</Typography>
            </Grid>
            <Grid item xs={12} sm={3}>
              <Typography variant="caption" fontWeight={700} textTransform="uppercase" letterSpacing={0.5} color="text.secondary">Precision</Typography>
              <Box mt={0.5}><ConversionBadge /></Box>
            </Grid>
            <Grid item xs={12} sm={3}>
              <Typography variant="caption" fontWeight={700} textTransform="uppercase" letterSpacing={0.5} color="text.secondary">Est. Value</Typography>
              <Typography fontWeight={700} mt={0.5} color="success.main">
                ${valueUsd.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} USD
              </Typography>
            </Grid>
          </Grid>
        </CardContent>
      </Card>

      {/* Order lines */}
      <Card sx={{ mb: 2.5 }}>
        <CardContent>
          <Typography variant="h6" fontWeight={700} mb={2}>Order Lines</Typography>
          <TableContainer component={Paper} variant="outlined" sx={{ overflowX: 'auto' }}>
            <Table>
              <TableHead>
                <TableRow sx={{ bgcolor: '#02519B' }}>
                  {['Item #', 'Description', 'Qty', 'Unit KG', 'Unit LBS', 'Ext. KG', 'Ext. LBS', '$/cwt', 'Ext. $'].map(h => (
                    <TableCell key={h} sx={{ color: 'white', fontWeight: 700, fontSize: 12, whiteSpace: 'nowrap' }}>{h}</TableCell>
                  ))}
                </TableRow>
              </TableHead>
              <TableBody>
                {order.lines.map(line => (
                  <TableRow key={line.item.id} hover>
                    <TableCell><strong>{line.item.id}</strong></TableCell>
                    <TableCell>{line.item.description}</TableCell>
                    <TableCell><strong>{line.qty}</strong></TableCell>
                    <TableCell sx={{ fontFamily: 'monospace', color: 'text.secondary' }}>
                      {formatKg(line.item.unitWeightKg)}
                    </TableCell>
                    <TableCell sx={{ fontFamily: 'monospace', color: 'primary.main', fontWeight: 700 }}>
                      {formatLbs(convertKgToLbs(line.item.unitWeightKg), order.precision)}
                    </TableCell>
                    <TableCell sx={{ fontFamily: 'monospace', color: 'text.secondary' }}>
                      {formatKg(line.item.unitWeightKg * line.qty)}
                    </TableCell>
                    <TableCell sx={{ fontFamily: 'monospace', color: 'primary.main', fontWeight: 700 }}>
                      {formatLbs(convertKgToLbs(line.item.unitWeightKg) * line.qty, order.precision)}
                    </TableCell>
                    <TableCell sx={{ fontFamily: 'monospace', color: 'text.secondary' }}>
                      ${line.item.pricePerCwt.toFixed(2)}
                    </TableCell>
                    <TableCell sx={{ fontFamily: 'monospace', color: 'success.main', fontWeight: 700 }}>
                      ${((convertKgToLbs(line.item.unitWeightKg) * line.qty / 100) * line.item.pricePerCwt).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
              <TableFooter>
                <TableRow sx={{ bgcolor: 'grey.100', borderTop: '2px solid #02519B' }}>
                  <TableCell colSpan={5} sx={{ fontWeight: 700, textAlign: 'right', color: 'text.secondary' }}>TOTALS</TableCell>
                  <TableCell sx={{ fontFamily: 'monospace', fontWeight: 900 }}>{formatKg(totalKg)} kg</TableCell>
                  <TableCell sx={{ fontFamily: 'monospace', fontWeight: 900, color: 'primary.main', fontSize: 15 }}>
                    {formatLbs(totalLbs, precision)} lbs
                  </TableCell>
                  <TableCell />
                  <TableCell sx={{ fontFamily: 'monospace', fontWeight: 900, color: 'success.main', fontSize: 15 }}>
                    ${valueUsd.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </TableCell>
                </TableRow>
              </TableFooter>
            </Table>
          </TableContainer>
        </CardContent>
      </Card>

      {/* Actions */}
      <Card>
        <CardContent>
          <Typography variant="h6" fontWeight={700} mb={2}>
            {isDraft ? 'Order Actions' : 'Export & EDI'}
          </Typography>
          <Box sx={{ display: 'flex', gap: 1.5, flexWrap: 'wrap' }}>
            {!isDraft && (
              <>
                <Button variant="outlined" startIcon={<TableViewIcon />} onClick={() => handleExport('xlsx')}>
                  Export Excel
                </Button>
                <Button variant="outlined" startIcon={<DescriptionIcon />} onClick={() => handleExport('docx')}>
                  Export Word
                </Button>
                <Button variant="outlined" startIcon={<PictureAsPdfIcon />} onClick={() => handleExport('pdf')}>
                  Export PDF
                </Button>
                <Button variant="outlined" startIcon={<CableIcon />}
                  onClick={() => navigate('/edi', { state: { lines: order.lines, orderDate: order.orderDate, orderId: order.id } })}>
                  Generate EDI
                </Button>
              </>
            )}
            {isDraft && (
              <>
                <Button variant="contained" color="warning" startIcon={<CheckCircleIcon />}
                  sx={{ bgcolor: '#F0682E', '&:hover': { bgcolor: '#d4531f' } }}
                  onClick={handleComplete}>
                  Complete Order
                </Button>
                <Button variant="outlined" color="error" startIcon={<DeleteIcon />}
                  onClick={() => setDeleteOpen(true)}>
                  Delete Draft
                </Button>
              </>
            )}
            <Box sx={{ flex: 1 }} />
            <Button variant="outlined" startIcon={<ArrowBackIcon />} onClick={() => navigate(backPath)}>
              Back to {backLabel}
            </Button>
          </Box>
        </CardContent>
      </Card>

      {/* Delete confirmation */}
      <Dialog open={deleteOpen} onClose={() => setDeleteOpen(false)}>
        <DialogTitle>Delete draft {order.id}?</DialogTitle>
        <DialogActions>
          <Button onClick={() => setDeleteOpen(false)}>Keep Draft</Button>
          <Button color="error" variant="contained" onClick={handleDelete}>Yes, Delete</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
