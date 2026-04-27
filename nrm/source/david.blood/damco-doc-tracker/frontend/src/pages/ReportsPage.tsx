import {
  Container,
  Typography,
  Box,
  CircularProgress,
  Alert,
  Paper,
  Table,
  TableContainer,
  TableHead,
  TableBody,
  TableRow,
  TableCell,
  LinearProgress,
  Card,
  CardActionArea,
  useMediaQuery,
} from '@mui/material';
import ScheduleIcon from '@mui/icons-material/Schedule';
import DescriptionIcon from '@mui/icons-material/Description';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import { useNavigate } from 'react-router-dom';
import { useReportMetrics } from '../hooks/useReportMetrics';
import MetricCard from '../components/MetricCard';

export default function ReportsPage() {
  const navigate = useNavigate();
  const { metrics, loading, error } = useReportMetrics();
  const isMobile = useMediaQuery('(max-width:767px)');

  if (loading) {
    return (
      <Container maxWidth="lg" sx={{ py: 3, textAlign: 'center' }}>
        <CircularProgress aria-label="Loading reports" />
      </Container>
    );
  }

  if (error || !metrics) {
    return (
      <Container maxWidth="lg" sx={{ py: 3 }}>
        <Alert severity="error">{error ?? 'Failed to load report data.'}</Alert>
      </Container>
    );
  }

  const maxCount = Math.max(...metrics.statusBreakdown.map((s) => s.count), 1);

  return (
    <Container maxWidth="lg" sx={{ py: 3 }}>
      <Typography variant="h5" component="h1" sx={{ mb: 3 }}>
        Reports
      </Typography>

      {/* Metric cards */}
      <Box sx={{ display: 'flex', gap: 2, mb: 4, flexWrap: 'wrap' }}>
        <MetricCard
          icon={<ScheduleIcon fontSize="large" />}
          label="Avg Response Time"
          value={metrics.avgResponseTimeDays !== null ? `${metrics.avgResponseTimeDays} days` : 'N/A'}
          subLabel="Business days"
        />
        <MetricCard
          icon={<DescriptionIcon fontSize="large" />}
          label="Total Documents"
          value={metrics.totalDocuments}
        />
        <MetricCard
          icon={<WarningAmberIcon fontSize="large" />}
          label="Aging Documents"
          value={metrics.agingDocumentCount}
          subLabel="Past threshold"
        />
      </Box>

      {/* Status breakdown */}
      <Paper sx={{ p: 3, mb: 4 }}>
        <Typography variant="h6" sx={{ mb: 2 }}>Status Breakdown</Typography>
        {metrics.statusBreakdown.map((item) => (
          <Box key={item.status} sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 1.5 }}>
            <Typography variant="body2" sx={{ minWidth: 140 }}>{item.status}</Typography>
            <Box sx={{ flex: 1 }}>
              <LinearProgress
                variant="determinate"
                value={(item.count / maxCount) * 100}
                aria-label={`${item.status}: ${item.count} documents`}
                sx={{ height: 12, borderRadius: 1 }}
              />
            </Box>
            <Typography variant="body2" sx={{ minWidth: 30, textAlign: 'right', fontWeight: 600 }}>
              {item.count}
            </Typography>
          </Box>
        ))}
      </Paper>

      {/* Aging documents table */}
      {metrics.agingDocuments.length > 0 && (
        <Paper sx={{ p: 3 }}>
          <Typography variant="h6" sx={{ mb: 2 }}>Aging Documents</Typography>
          {isMobile ? (
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
              {metrics.agingDocuments.map((doc) => (
                <Card key={doc.id} variant="outlined">
                  <CardActionArea
                    onClick={() => navigate(`/documents/${doc.id}`)}
                    sx={{ p: 2 }}
                    aria-label={`${doc.name} — ${doc.currentStatus}, ${doc.daysAging} days aging`}
                  >
                    <Typography sx={{ fontWeight: 600, color: 'text.primary', mb: 0.5 }}>{doc.name}</Typography>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <Typography variant="body2" color="text.secondary">{doc.documentType}</Typography>
                      <Typography variant="body2" color="text.secondary">{doc.currentStatus}</Typography>
                    </Box>
                    <Typography variant="body2" sx={{ mt: 0.5, fontWeight: 600, color: 'warning.main' }}>
                      {doc.daysAging} days aging
                    </Typography>
                  </CardActionArea>
                </Card>
              ))}
            </Box>
          ) : (
          <TableContainer>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Name</TableCell>
                <TableCell>Type</TableCell>
                <TableCell>Status</TableCell>
                <TableCell align="right">Days Aging</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {metrics.agingDocuments.map((doc) => (
                <TableRow
                  key={doc.id}
                  hover
                  sx={{ cursor: 'pointer' }}
                  onClick={() => navigate(`/documents/${doc.id}`)}
                  onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); navigate(`/documents/${doc.id}`); } }}
                  tabIndex={0}
                  role="link"
                  aria-label={`${doc.name} — ${doc.currentStatus}, ${doc.daysAging} days aging`}
                >
                  <TableCell>{doc.name}</TableCell>
                  <TableCell>{doc.documentType}</TableCell>
                  <TableCell>{doc.currentStatus}</TableCell>
                  <TableCell align="right">{doc.daysAging}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          </TableContainer>
          )}
        </Paper>
      )}
    </Container>
  );
}
