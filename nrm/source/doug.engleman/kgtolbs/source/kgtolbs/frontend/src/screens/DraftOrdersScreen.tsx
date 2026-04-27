// src/screens/DraftOrdersScreen.tsx
// Lists all draft orders from OrdersContext.

import { useNavigate } from 'react-router-dom';
import {
  Box, Typography, Card, CardContent, Button, Alert,
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
  Paper, Tooltip,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import EditNoteIcon from '@mui/icons-material/EditNote';
import { useDraftOrders, orderValueUsd } from '../context/OrdersContext';
import { usePrecision } from '../context/PrecisionContext';
import { convertKgToLbs, formatLbs, formatKg } from '../utils/conversionEngine';

export default function DraftOrdersScreen() {
  const navigate = useNavigate();
  const { precision } = usePrecision();
  const drafts = useDraftOrders();

  return (
    <Box>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 1 }}>
        <EditNoteIcon sx={{ fontSize: 36, color: 'warning.main' }} />
        <Box>
          <Typography variant="caption" color="text.secondary">Home /</Typography>
          <Typography variant="h4" fontWeight={900}>Draft Orders</Typography>
        </Box>
      </Box>
      <Typography color="text.secondary" mb={3}>
        Saved draft orders — click any row to open, complete, or delete.
      </Typography>

      {drafts.length === 0 ? (
        <Alert severity="info"
          action={
            <Button size="small" color="inherit" onClick={() => navigate('/order')}>
              New Order
            </Button>
          }
        >
          No draft orders. Start a new order and choose "Save as Draft" to keep it here.
        </Alert>
      ) : (
        <Card>
          <CardContent sx={{ p: 0, '&:last-child': { pb: 0 } }}>
            <TableContainer component={Paper} variant="outlined" sx={{ overflowX: 'auto' }}>
              <Table>
                <TableHead>
                  <TableRow sx={{ bgcolor: '#F0682E' }}>
                    {['Order #', 'Customer', 'Date', 'Items', 'Total KG', 'Total LBS', 'Est. Value (USD)'].map(h => (
                      <TableCell key={h} sx={{ color: 'white', fontWeight: 700, fontSize: 12, whiteSpace: 'nowrap' }}>{h}</TableCell>
                    ))}
                  </TableRow>
                </TableHead>
                <TableBody>
                  {drafts.map(order => {
                    const totalKg  = order.lines.reduce((s, l) => s + l.item.unitWeightKg * l.qty, 0);
                    const totalLbs = order.lines.reduce((s, l) => s + convertKgToLbs(l.item.unitWeightKg) * l.qty, 0);
                    const valueUsd = orderValueUsd(order);
                    return (
                      <Tooltip key={order.id} title="Click to open draft" placement="left">
                        <TableRow
                          hover
                          sx={{ cursor: 'pointer' }}
                          onClick={() => navigate(`/drafts/${order.id}`)}
                        >
                          <TableCell><strong>{order.id}</strong></TableCell>
                          <TableCell>{order.customer}</TableCell>
                          <TableCell>{order.orderDate}</TableCell>
                          <TableCell>{order.lines.length}</TableCell>
                          <TableCell sx={{ fontFamily: 'monospace' }}>{formatKg(totalKg)}</TableCell>
                          <TableCell sx={{ fontFamily: 'monospace', fontWeight: 700, color: '#F0682E' }}>
                            {formatLbs(totalLbs, precision)}
                          </TableCell>
                          <TableCell sx={{ fontFamily: 'monospace', color: 'success.main', fontWeight: 700 }}>
                            ${valueUsd.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                          </TableCell>
                        </TableRow>
                      </Tooltip>
                    );
                  })}
                </TableBody>
              </Table>
            </TableContainer>
            <Box sx={{ p: 2, display: 'flex', justifyContent: 'flex-end' }}>
              <Button variant="contained" startIcon={<AddIcon />}
                sx={{ bgcolor: '#F0682E', '&:hover': { bgcolor: '#d4531f' } }}
                onClick={() => navigate('/order')}>
                New Order
              </Button>
            </Box>
          </CardContent>
        </Card>
      )}
    </Box>
  );
}
