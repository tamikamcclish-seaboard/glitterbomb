import { useState, useEffect, useCallback } from 'react';
import { useNavigate, useParams, Link as RouterLink } from 'react-router-dom';
import {
  Box, Typography, Button, Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, Paper, TablePagination, Stack, IconButton,
  Skeleton, Link, Tooltip,
} from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import EditIcon from '@mui/icons-material/Edit';
import DownloadIcon from '@mui/icons-material/Download';
import { getReport, runReport, getReportExportUrl, type SavedReport, type ReportRunResult } from '../../api/reports';

const CURRENCY_KEYS = [
  'requestedAmount', 'approvedAmount', 'spentAmount', 'forecastAmount',
  'totalBudget', 'totalActual', 'totalForecast', 'remainingBudget',
];
const PERCENT_KEYS = ['roi', 'percentComplete', 'budgetVariance'];
const DATE_KEYS = ['createdAt', 'updatedAt', 'approvedDate', 'closedDate', 'startDate', 'endDate'];

function formatCellValue(key: string, value: unknown): React.ReactNode {
  if (value == null || value === '') return '—';

  if (key === 'arNumber') {
    return value as React.ReactNode;
  }

  if (CURRENCY_KEYS.includes(key)) {
    const num = Number(value);
    return isNaN(num)
      ? String(value)
      : `$${num.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`;
  }

  if (PERCENT_KEYS.includes(key)) {
    const num = Number(value);
    return isNaN(num) ? String(value) : `${num.toFixed(1)}%`;
  }

  if (DATE_KEYS.includes(key)) {
    const d = new Date(String(value));
    return isNaN(d.getTime())
      ? String(value)
      : d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  }

  return String(value);
}

function isNumericColumn(key: string): boolean {
  return CURRENCY_KEYS.includes(key) || PERCENT_KEYS.includes(key);
}

export default function ReportRunPage() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const reportId = Number(id);

  const [report, setReport] = useState<SavedReport | null>(null);
  const [result, setResult] = useState<ReportRunResult | null>(null);
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(50);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (report) document.title = `${report.name} — HELM`;
  }, [report]);

  const fetchReport = useCallback(async () => {
    try {
      const r = await getReport(reportId);
      setReport(r);
    } catch (err) {
      console.error('Failed to load report:', err);
    }
  }, [reportId]);

  const fetchResults = useCallback(async () => {
    setLoading(true);
    try {
      const r = await runReport(reportId, page + 1, pageSize);
      setResult(r);
    } catch (err) {
      console.error('Failed to run report:', err);
    } finally {
      setLoading(false);
    }
  }, [reportId, page, pageSize]);

  useEffect(() => { fetchReport(); }, [fetchReport]);
  useEffect(() => { fetchResults(); }, [fetchResults]);

  const handlePageChange = (_: unknown, newPage: number) => setPage(newPage);
  const handlePageSizeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setPageSize(parseInt(e.target.value, 10));
    setPage(0);
  };

  return (
    <Box>
      {/* Header */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 3 }}>
        <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
          <IconButton onClick={() => navigate('/reports')} aria-label="Back to reports">
            <ArrowBackIcon />
          </IconButton>
          <Box>
            <Typography variant="h4" sx={{ fontWeight: 700 }}>
              {report?.name || <Skeleton width={200} />}
            </Typography>
            {report?.description && (
              <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                {report.description}
              </Typography>
            )}
          </Box>
        </Stack>
        <Stack direction="row" spacing={1}>
          {report && !report.isSystem && (
            <Tooltip title="Edit Report">
              <IconButton onClick={() => navigate(`/reports/${reportId}/edit`)} aria-label="Edit report">
                <EditIcon />
              </IconButton>
            </Tooltip>
          )}
          <Button
            variant="outlined"
            startIcon={<DownloadIcon />}
            component="a"
            href={getReportExportUrl(reportId)}
            download
          >
            Export CSV
          </Button>
        </Stack>
      </Box>

      {/* Results count */}
      {result && (
        <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
          Showing {result.data.length === 0 ? 0 : (page * pageSize) + 1}–{Math.min((page + 1) * pageSize, result.total)} of {result.total} results
        </Typography>
      )}

      {/* Table */}
      <TableContainer component={Paper} variant="outlined">
        <Table size="small" stickyHeader aria-label="Report results">
          <TableHead>
            <TableRow>
              {result?.columns.map(col => (
                <TableCell
                  key={col.key}
                  sx={{
                    fontWeight: 600,
                    whiteSpace: 'nowrap',
                    textAlign: isNumericColumn(col.key) ? 'right' : 'left',
                    backgroundColor: '#F8FAFC',
                  }}
                >
                  {col.label}
                </TableCell>
              ))}
            </TableRow>
          </TableHead>
          <TableBody>
            {loading ? (
              [...Array(5)].map((_, i) => (
                <TableRow key={i}>
                  {(result?.columns || [{ key: 'a' }, { key: 'b' }, { key: 'c' }]).map((_col, j) => (
                    <TableCell key={j}><Skeleton /></TableCell>
                  ))}
                </TableRow>
              ))
            ) : result?.data.length === 0 ? (
              <TableRow>
                <TableCell colSpan={result?.columns.length || 1} sx={{ textAlign: 'center', py: 4 }}>
                  <Typography color="text.secondary">No data found for this report configuration.</Typography>
                </TableCell>
              </TableRow>
            ) : (
              result?.data.map((row, rowIdx) => (
                <TableRow key={rowIdx} hover>
                  {result.columns.map(col => (
                    <TableCell
                      key={col.key}
                      sx={{
                        textAlign: isNumericColumn(col.key) ? 'right' : 'left',
                        fontFamily: CURRENCY_KEYS.includes(col.key) ? 'monospace' : undefined,
                      }}
                    >
                      {col.key === 'arNumber' && row.id ? (
                        <Link
                          component={RouterLink}
                          to={`/investments/${row.id}`}
                          underline="hover"
                        >
                          {String(row[col.key])}
                        </Link>
                      ) : (
                        formatCellValue(col.key, row[col.key])
                      )}
                    </TableCell>
                  ))}
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </TableContainer>

      {result && (
        <TablePagination
          component="div"
          count={result.total}
          page={page}
          onPageChange={handlePageChange}
          rowsPerPage={pageSize}
          onRowsPerPageChange={handlePageSizeChange}
          rowsPerPageOptions={[25, 50, 100]}
        />
      )}
    </Box>
  );
}
