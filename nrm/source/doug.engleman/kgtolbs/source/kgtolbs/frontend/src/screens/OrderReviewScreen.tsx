// src/screens/OrderReviewScreen.tsx
// Lists all completed orders. Click a row to view order detail.

import { useNavigate } from 'react-router-dom';
import {
  Box, Typography, Card, CardContent, Button,
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
  Paper, Chip, Alert,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import { usePrecision } from '../context/PrecisionContext';
import { useCompletedOrders, orderTotals, orderValueUsd } from '../context/OrdersContext';
import { formatKg, formatLbs } from '../utils/conversionEngine';

export default function OrderReviewScreen() {
  const navigate = useNavigate();
  const { precision } = usePrecision();
  const completed = useCompletedOrders();

  return (
    <Box>
      <Box sx={{ mb: 4, display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', flexWrap: 'wrap', gap: 2 }}>
        <Box>
          <Typography variant="caption" color="text.secondary">Home / Order Review</Typography>
          <Typography variant="h4" fontWeight={900}>Order Review</Typography>
          <Typography color="text.secondary">All completed orders. Click a row to view details, exports, and EDI.</Typography>
        </Box>
        <Button variant="contained" startIcon={<AddIcon />} onClick={() => navigate('/order')}>
          New Order
        </Button>
      </Box>

      {completed.length === 0 ? (
        <Alert severity="info"
          action={<Button color="inherit" size="small" onClick={() => navigate('/order')}>New Order</Button>}
        >
          No completed orders yet. Complete an order to see it here.
        </Alert>
      ) : (
        <Card>
          <CardContent>
            <TableContainer component={Paper} variant="outlined" sx={{ overflowX: 'auto' }}>
              <Table>
                <TableHead>
                  <TableRow sx={{ bgcolor: '#02519B' }}>
                    {['Order #', 'Customer', 'Date', 'Items', 'Total KG', 'Total LBS', 'Est. Value (USD)', 'Precision'].map(h => (
                      <TableCell key={h} sx={{ color: 'white', fontWeight: 700, fontSize: 12, whiteSpace: 'nowrap' }}>{h}</TableCell>
                    ))}
                  </TableRow>
                </TableHead>
                <TableBody>
                  {[...completed]
                    .sort((a, b) => b.orderDate.localeCompare(a.orderDate))
                    .map(order => {
                      const { totalKg, totalLbs } = orderTotals(order, precision);
                      const valueUsd = orderValueUsd(order);
                      return (
                        <TableRow
                          key={order.id}
                          hover
                          sx={{ cursor: 'pointer' }}
                          onClick={() => navigate(`/review/${order.id}`)}
                        >
                          <TableCell><strong>{order.id}</strong></TableCell>
                          <TableCell>{order.customer}</TableCell>
                          <TableCell>{order.orderDate}</TableCell>
                          <TableCell>{order.lines.length}</TableCell>
                          <TableCell sx={{ fontFamily: 'monospace' }}>{formatKg(totalKg)} kg</TableCell>
                          <TableCell sx={{ fontFamily: 'monospace', color: '#02519B', fontWeight: 700 }}>{formatLbs(totalLbs, precision)}</TableCell>
                          <TableCell sx={{ fontFamily: 'monospace' }}>${valueUsd.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</TableCell>
                          <TableCell>
                            <Chip
                              label={order.precision === 'full' ? 'Full' : `${order.precision}dp`}
                              size="small" color="primary" variant="outlined"
                            />
                          </TableCell>
                        </TableRow>
                      );
                    })}
                </TableBody>
              </Table>
            </TableContainer>
          </CardContent>
        </Card>
      )}
    </Box>
  );
}
