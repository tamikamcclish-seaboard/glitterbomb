import { useState, useEffect, useMemo } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import {
  Box, Typography, Button, Paper, Table, TableBody, TableCell,
  TableContainer, TableHead, TableRow, Stack, Card, CardContent,
  CircularProgress, Chip,
} from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import {
  Chart as ChartJS,
  CategoryScale, LinearScale, BarElement, Tooltip as ChartTooltip, Legend,
} from 'chart.js';
import { Bar as BarChart } from 'react-chartjs-2';
import { compareScenarios, type ScenarioComparison } from '../../api/scenarios';

// Register Chart.js components
ChartJS.register(CategoryScale, LinearScale, BarElement, ChartTooltip, Legend);

const formatCurrency = (val: number) =>
  `$${val.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`;

const formatPct = (val: number) =>
  `${val >= 0 ? '+' : ''}${val.toFixed(1)}%`;

export default function ScenarioComparePage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const idA = Number(searchParams.get('a'));
  const idB = Number(searchParams.get('b'));

  useEffect(() => { document.title = 'Compare Scenarios — HELM'; }, []);

  const [data, setData] = useState<ScenarioComparison | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!idA || !idB) {
      setError('Both scenario IDs are required (query params a and b).');
      setLoading(false);
      return;
    }
    const fetch = async () => {
      setLoading(true);
      try {
        const result = await compareScenarios(idA, idB);
        setData(result);
      } catch (err) {
        console.error('Failed to compare scenarios:', err);
        setError('Failed to load comparison.');
      } finally {
        setLoading(false);
      }
    };
    fetch();
  }, [idA, idB]);

  // Derived
  const totalDiff = data ? data.scenarioB.total - data.scenarioA.total : 0;
  const totalDiffPct = data && data.scenarioA.total !== 0
    ? (totalDiff / data.scenarioA.total) * 100
    : 0;

  const grandTotalA = data?.segments.reduce((s, seg) => s + seg.a, 0) ?? 0;
  const grandTotalB = data?.segments.reduce((s, seg) => s + seg.b, 0) ?? 0;
  const grandDiff = grandTotalB - grandTotalA;
  const grandDiffPct = grandTotalA !== 0 ? (grandDiff / grandTotalA) * 100 : 0;

  // Chart data
  const chartData = useMemo(() => {
    if (!data) return null;
    return {
      labels: data.segments.map((s) => s.segment),
      datasets: [
        {
          label: data.scenarioA.name,
          data: data.segments.map((s) => s.a),
          backgroundColor: '#1976d2',
        },
        {
          label: data.scenarioB.name,
          data: data.segments.map((s) => s.b),
          backgroundColor: '#ed6c02',
        },
      ],
    };
  }, [data]);

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
        <CircularProgress />
      </Box>
    );
  }

  if (error || !data) {
    return (
      <Box sx={{ py: 4 }}>
        <Typography color="error">{error || 'No data available.'}</Typography>
        <Button startIcon={<ArrowBackIcon />} onClick={() => navigate('/scenarios')} sx={{ mt: 2 }}>
          Back to Scenarios
        </Button>
      </Box>
    );
  }

  return (
    <Box>
      {/* Header */}
      <Stack direction="row" sx={{ alignItems: 'center', mb: 3 }} spacing={2}>
        <Button startIcon={<ArrowBackIcon />} onClick={() => navigate('/scenarios')}>
          Back
        </Button>
        <Typography variant="h5" sx={{ fontWeight: 700 }}>
          Comparing: {data.scenarioA.name} vs {data.scenarioB.name}
        </Typography>
      </Stack>

      {/* KPI Row */}
      <Stack direction="row" spacing={2} sx={{ mb: 4 }}>
        <Card sx={{ flex: 1 }}>
          <CardContent>
            <Typography variant="body2" color="text.secondary">{data.scenarioA.name}</Typography>
            <Typography variant="h5" sx={{ fontWeight: 700, color: 'primary.main' }}>
              {formatCurrency(data.scenarioA.total)}
            </Typography>
          </CardContent>
        </Card>
        <Card sx={{ flex: 1 }}>
          <CardContent>
            <Typography variant="body2" color="text.secondary">{data.scenarioB.name}</Typography>
            <Typography variant="h5" sx={{ fontWeight: 700, color: '#ed6c02' }}>
              {formatCurrency(data.scenarioB.total)}
            </Typography>
          </CardContent>
        </Card>
        <Card sx={{ flex: 1 }}>
          <CardContent>
            <Typography variant="body2" color="text.secondary">Difference ($)</Typography>
            <Typography
              variant="h5"
              sx={{ fontWeight: 700, color: totalDiff <= 0 ? 'success.main' : 'error.main' }}
            >
              {totalDiff <= 0 ? '' : '+'}{formatCurrency(totalDiff)}
            </Typography>
          </CardContent>
        </Card>
        <Card sx={{ flex: 1 }}>
          <CardContent>
            <Typography variant="body2" color="text.secondary">Difference (%)</Typography>
            <Typography
              variant="h5"
              sx={{ fontWeight: 700, color: totalDiffPct <= 0 ? 'success.main' : 'error.main' }}
            >
              {formatPct(totalDiffPct)}
            </Typography>
          </CardContent>
        </Card>
      </Stack>

      {/* Comparison Table */}
      <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>Segment Comparison</Typography>
      <TableContainer component={Paper} sx={{ mb: 4 }}>
        <Table size="small" aria-label="Scenario segment comparison">
          <TableHead>
            <TableRow sx={{ backgroundColor: '#F8FAFC' }}>
              <TableCell>Segment</TableCell>
              <TableCell align="right">{data.scenarioA.name} ($)</TableCell>
              <TableCell align="right">{data.scenarioB.name} ($)</TableCell>
              <TableCell align="right">Difference ($)</TableCell>
              <TableCell align="right">Difference (%)</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {data.segments.map((seg) => {
              const pct = seg.a !== 0 ? ((seg.b - seg.a) / seg.a) * 100 : 0;
              const isPositive = seg.diff > 0;
              return (
                <TableRow key={seg.segment}>
                  <TableCell>{seg.segment}</TableCell>
                  <TableCell align="right" sx={{ fontFamily: 'monospace' }}>{formatCurrency(seg.a)}</TableCell>
                  <TableCell align="right" sx={{ fontFamily: 'monospace' }}>{formatCurrency(seg.b)}</TableCell>
                  <TableCell align="right">
                    <Chip
                      label={`${seg.diff > 0 ? '+' : ''}${formatCurrency(seg.diff)}`}
                      size="small"
                      color={isPositive ? 'error' : 'success'}
                      variant="outlined"
                    />
                  </TableCell>
                  <TableCell align="right">
                    <Typography
                      variant="body2"
                      color={isPositive ? 'error.main' : 'success.main'}
                    >
                      {formatPct(pct)}
                    </Typography>
                  </TableCell>
                </TableRow>
              );
            })}
            {/* Totals row */}
            <TableRow sx={{ bgcolor: 'action.hover' }}>
              <TableCell sx={{ fontWeight: 700 }}>Total</TableCell>
              <TableCell align="right" sx={{ fontWeight: 700, fontFamily: 'monospace' }}>{formatCurrency(grandTotalA)}</TableCell>
              <TableCell align="right" sx={{ fontWeight: 700, fontFamily: 'monospace' }}>{formatCurrency(grandTotalB)}</TableCell>
              <TableCell align="right">
                <Chip
                  label={`${grandDiff > 0 ? '+' : ''}${formatCurrency(grandDiff)}`}
                  size="small"
                  color={grandDiff > 0 ? 'error' : 'success'}
                  variant="outlined"
                  sx={{ fontWeight: 700 }}
                />
              </TableCell>
              <TableCell align="right">
                <Typography
                  variant="body2"
                  sx={{ fontWeight: 700, color: grandDiff > 0 ? 'error.main' : 'success.main' }}
                >
                  {formatPct(grandDiffPct)}
                </Typography>
              </TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </TableContainer>

      {/* Chart */}
      <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>Comparison Chart</Typography>
      <Paper sx={{ p: 3, mb: 4 }}>
        {chartData && (
          <BarChart
            data={chartData}
            options={{
              indexAxis: 'y',
              responsive: true,
              plugins: {
                legend: { position: 'top' },
                tooltip: {
                  callbacks: {
                    label: (ctx) => `${ctx.dataset.label}: ${formatCurrency(ctx.parsed.x ?? 0)}`,
                  },
                },
              },
              scales: {
                x: {
                  ticks: {
                    callback: (val) => formatCurrency(val as number),
                  },
                },
              },
            }}
          />
        )}
      </Paper>
    </Box>
  );
}
