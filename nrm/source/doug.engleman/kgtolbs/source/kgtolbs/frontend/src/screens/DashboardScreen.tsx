// src/screens/DashboardScreen.tsx

import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box, Typography, Grid, Card, CardContent, TextField, Button,
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Paper, Chip,
} from '@mui/material';
import StraightenIcon from '@mui/icons-material/Straighten';
import Inventory2Icon from '@mui/icons-material/Inventory2';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import CalculateIcon from '@mui/icons-material/Calculate';
import AddIcon from '@mui/icons-material/Add';
import { usePrecision } from '../context/PrecisionContext';
import { useOrders, orderTotals } from '../context/OrdersContext';
import PrecisionSelector from '../components/PrecisionSelector';
import { convertKgToLbs, formatLbs, formatKg, precisionLabel, validateWeight } from '../utils/conversionEngine';
import { KG_TO_LBS } from '../utils/conversionEngine';

export default function DashboardScreen() {
  const { precision } = usePrecision();
  const navigate = useNavigate();
  const { orders } = useOrders();
  const [calcKg, setCalcKg] = useState('');

  const recentOrders = [...orders]
    .sort((a, b) => b.orderDate.localeCompare(a.orderDate))
    .slice(0, 8);

  const calcResult = (() => {
    if (!calcKg) return null;
    if (!validateWeight(calcKg)) return null;
    return formatLbs(convertKgToLbs(Number(calcKg)), precision);
  })();

  const completedCount = orders.filter(o => o.status === 'completed').length;
  const draftCount     = orders.filter(o => o.status === 'draft').length;

  return (
    <Box>
      <Box sx={{ mb: 4 }}>
        <Typography variant="caption" color="text.secondary">Home</Typography>
        <Typography variant="h4" fontWeight={900}>Welcome Back</Typography>
        <Typography color="text.secondary">KG → LBS Order Management — Seaboard Foods Pork Division</Typography>
      </Box>

      {/* Stat cards */}
      <Grid container spacing={2.5} sx={{ mb: 3 }}>
        <Grid item xs={12} sm={4}>
          <Card sx={{ transition: 'all .2s', '&:hover': { boxShadow: 4, transform: 'translateY(-2px)' } }}>
            <CardContent sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
              <Box sx={{ width: 44, height: 44, bgcolor: 'primary.50', borderRadius: 2, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <StraightenIcon color="primary" />
              </Box>
              <Typography variant="h5" fontWeight={900}>2.20462</Typography>
              <Typography variant="caption" color="text.secondary" textTransform="uppercase" letterSpacing={0.5}>Conversion Factor</Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={4}>
          <Card sx={{ transition: 'all .2s', cursor: 'pointer', '&:hover': { boxShadow: 4, transform: 'translateY(-2px)' } }} onClick={() => navigate('/review')}>
            <CardContent sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
              <Box sx={{ width: 44, height: 44, bgcolor: 'success.50', borderRadius: 2, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <CheckCircleIcon color="success" />
              </Box>
              <Typography variant="h5" fontWeight={900}>{completedCount}</Typography>
              <Typography variant="caption" color="text.secondary" textTransform="uppercase" letterSpacing={0.5}>Completed Orders</Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={4}>
          <Card sx={{ transition: 'all .2s', cursor: 'pointer', '&:hover': { boxShadow: 4, transform: 'translateY(-2px)' } }} onClick={() => navigate('/drafts')}>
            <CardContent sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
              <Box sx={{ width: 44, height: 44, bgcolor: 'warning.50', borderRadius: 2, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Inventory2Icon sx={{ color: '#F0682E' }} />
              </Box>
              <Typography variant="h5" fontWeight={900}>{draftCount}</Typography>
              <Typography variant="caption" color="text.secondary" textTransform="uppercase" letterSpacing={0.5}>Draft Orders</Typography>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Quick conversion calculator */}
      <Card sx={{ mb: 3 }}>
        <CardContent>
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2, flexWrap: 'wrap', gap: 1 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <CalculateIcon color="primary" />
              <Typography variant="h6" fontWeight={700}>Quick Conversion Calculator</Typography>
            </Box>
            <Chip label={precisionLabel(precision)} color="primary" size="small" variant="outlined" />
          </Box>

          <Box sx={{ mb: 2 }}>
            <Typography variant="caption" fontWeight={700} textTransform="uppercase" letterSpacing={0.5} color="text.secondary">Decimal Precision</Typography>
            <Box sx={{ mt: 1 }}><PrecisionSelector /></Box>
          </Box>

          <Box sx={{
            background: 'linear-gradient(135deg, #e8f0fb 0%, #f0f5ff 100%)',
            border: '1px solid rgba(2,81,155,.15)',
            borderRadius: 2,
            p: 3,
          }}>
            <Box sx={{ display: 'flex', alignItems: 'flex-end', gap: 2, flexWrap: 'wrap' }}>
              <Box sx={{ flex: 1, minWidth: 160 }}>
                <Typography variant="caption" fontWeight={700} textTransform="uppercase" letterSpacing={0.5} color="text.secondary" display="block" mb={0.75}>
                  Weight in Kilograms (KG)
                </Typography>
                <TextField
                  type="number"
                  placeholder="Enter kg..."
                  value={calcKg}
                  onChange={e => setCalcKg(e.target.value)}
                  inputProps={{ min: 0, step: 'any', 'aria-label': 'Weight in kilograms' }}
                  fullWidth
                  sx={{ '& input': { fontSize: 20, fontWeight: 700 } }}
                />
              </Box>
              <Typography variant="h5" color="warning.main" pb={1} fontWeight={700}>→</Typography>
              <Box sx={{ flex: 1, minWidth: 200 }}>
                <Typography variant="caption" fontWeight={700} textTransform="uppercase" letterSpacing={0.5} color="text.secondary" display="block" mb={0.75}>
                  Weight in Pounds (LBS)
                </Typography>
                <Box sx={{
                  border: '2px solid', borderColor: 'primary.main', borderRadius: 1.5,
                  p: '12px 14px', fontFamily: 'monospace', fontSize: 20, fontWeight: 700, color: 'primary.main',
                  minHeight: 56, display: 'flex', alignItems: 'center',
                }}>
                  {calcResult ?? '—'}
                </Box>
              </Box>
            </Box>
            <Typography variant="caption" color="text.secondary" sx={{ mt: 1.5, display: 'block', fontFamily: 'monospace' }}>
              Formula: lbs = kg × <span style={{ color: '#F0682E', fontWeight: 700 }}>{KG_TO_LBS}</span>
            </Typography>
          </Box>
        </CardContent>
      </Card>

      {/* Recent orders */}
      <Card>
        <CardContent>
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
            <Typography variant="h6" fontWeight={700}>Recent Orders</Typography>
            <Button variant="contained" size="small" startIcon={<AddIcon />} onClick={() => navigate('/order')}>
              New Order
            </Button>
          </Box>
          <TableContainer component={Paper} variant="outlined">
            <Table size="small">
              <TableHead>
                <TableRow sx={{ bgcolor: '#02519B' }}>
                  {['Order #', 'Customer', 'Date', 'Items', 'Total KG', 'Total LBS', 'Precision', 'Status'].map(h => (
                    <TableCell key={h} sx={{ color: 'white', fontWeight: 700, fontSize: 12 }}>{h}</TableCell>
                  ))}
                </TableRow>
              </TableHead>
              <TableBody>
                {recentOrders.map(order => {
                  const { totalKg, totalLbs } = orderTotals(order, precision);
                  const path = order.status === 'draft' ? `/drafts/${order.id}` : `/review/${order.id}`;
                  return (
                    <TableRow
                      key={order.id}
                      hover
                      sx={{ cursor: 'pointer' }}
                      onClick={() => navigate(path)}
                    >
                      <TableCell><strong>{order.id}</strong></TableCell>
                      <TableCell>{order.customer}</TableCell>
                      <TableCell>{order.orderDate}</TableCell>
                      <TableCell>{order.lines.length}</TableCell>
                      <TableCell sx={{ fontFamily: 'monospace' }}>{formatKg(totalKg)} kg</TableCell>
                      <TableCell sx={{ fontFamily: 'monospace', color: '#02519B', fontWeight: 700 }}>{formatLbs(totalLbs, precision)}</TableCell>
                      <TableCell>
                        <Chip
                          label={order.precision === 'full' ? 'Full' : `${order.precision}dp`}
                          size="small" color="primary" variant="outlined"
                        />
                      </TableCell>
                      <TableCell>
                        <Chip
                          label={order.status === 'completed' ? 'Completed' : 'Draft'}
                          size="small"
                          color={order.status === 'completed' ? 'success' : 'warning'}
                        />
                      </TableCell>
                    </TableRow>
                  );
                })}
                {recentOrders.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={8} align="center" sx={{ color: 'text.secondary', py: 3 }}>
                      No orders yet. Create your first order to get started.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </TableContainer>
        </CardContent>
      </Card>
    </Box>
  );
}
