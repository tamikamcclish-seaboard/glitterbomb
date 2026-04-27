import { useState, useMemo } from 'react'
import {
  Box,
  Checkbox,
  Chip,
  CircularProgress,
  IconButton,
  Link,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TableSortLabel,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material'
import BlockIcon from '@mui/icons-material/Block'
import { UsdaReport, ReportProgram, ReportFrequency } from '../types/reports'
import { RunState } from '../hooks/useReports'

type SortField = 'reportName' | 'usdaCategory' | 'addedDate' | 'reportProgram' | 'frequency' | 'slugId'
type SortDir = 'asc' | 'desc'

export interface ReportsTableProps {
  reports: UsdaReport[]
  loading: boolean
  error: string | null
  selectedIds: Set<string>
  onSelectionChange: (ids: Set<string>) => void
  onInactivate: (report: UsdaReport) => void
  runStates?: Record<string, RunState>
}

const ProgramChip = ({ program }: { program: ReportProgram }) => (
  <Chip
    label={program}
    size="small"
    sx={{
      backgroundColor: program === 'MPR' ? '#1565C0' : '#2E7D32',
      color: '#fff',
      fontWeight: 700,
      fontSize: '0.75rem',
    }}
  />
)

const FrequencyChip = ({ frequency }: { frequency: ReportFrequency }) => (
  <Chip
    label={frequency}
    size="small"
    sx={{ backgroundColor: '#4527A0', color: '#fff', fontWeight: 600, fontSize: '0.75rem' }}
  />
)

const RunStatusChip = ({ status }: { status: string }) => {
  const config: Record<string, { bg: string; color: string; label: string }> = {
    InProgress: { bg: '#FFF3E0', color: '#E65100', label: 'Running…' },
    Completed: { bg: '#E8F5E9', color: '#2E7D32', label: 'Completed' },
    Failed: { bg: '#FFEBEE', color: '#C62828', label: 'Failed' },
    Cancelled: { bg: '#FFF8E1', color: '#F57F17', label: 'Cancelled' },
  }
  const c = config[status] ?? { bg: '#ECEFF1', color: '#546E7A', label: status }
  return (
    <Chip
      label={c.label}
      size="small"
      sx={{ backgroundColor: c.bg, color: c.color, fontWeight: 600, fontSize: '0.75rem' }}
    />
  )
}

export default function ReportsTable({
  reports,
  loading,
  error,
  selectedIds,
  onSelectionChange,
  onInactivate,
  runStates = {},
}: ReportsTableProps) {
  const [searchTerm, setSearchTerm] = useState('')
  const [sortField, setSortField] = useState<SortField>('reportName')
  const [sortDir, setSortDir] = useState<SortDir>('asc')

  const filteredReports = useMemo(() => {
    const term = searchTerm.toLowerCase()
    const filtered = term
      ? reports.filter(
          r =>
            r.reportName.toLowerCase().includes(term) ||
            r.usdaCategory.toLowerCase().includes(term) ||
            r.slugId.toLowerCase().includes(term)
        )
      : reports

    return [...filtered].sort((a, b) => {
      const av = String(a[sortField] ?? '')
      const bv = String(b[sortField] ?? '')
      const cmp = av < bv ? -1 : av > bv ? 1 : 0
      return sortDir === 'asc' ? cmp : -cmp
    })
  }, [reports, searchTerm, sortField, sortDir])

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDir(prev => (prev === 'asc' ? 'desc' : 'asc'))
    } else {
      setSortField(field)
      setSortDir('asc')
    }
  }

  const allSelected = filteredReports.length > 0 && selectedIds.size === filteredReports.length
  const someSelected = selectedIds.size > 0 && selectedIds.size < filteredReports.length

  const handleSelectAll = () => {
    if (allSelected) {
      onSelectionChange(new Set())
    } else {
      onSelectionChange(new Set(filteredReports.map(r => r.reportId)))
    }
  }

  const handleToggleRow = (reportId: string) => {
    const next = new Set(selectedIds)
    if (next.has(reportId)) {
      next.delete(reportId)
    } else {
      next.add(reportId)
    }
    onSelectionChange(next)
  }

  const COL_COUNT = 10

  return (
    <Box>
      <Box sx={{ mb: 2 }}>
        <TextField
          size="small"
          placeholder="Search by name, category, or ID…"
          value={searchTerm}
          onChange={e => setSearchTerm(e.target.value)}
          sx={{ width: 360 }}
          inputProps={{ 'aria-label': 'Search reports' }}
        />
      </Box>

      <TableContainer component={Paper} variant="outlined">
        <Table stickyHeader size="small">
          <TableHead>
            <TableRow>
              <TableCell padding="checkbox">
                <Checkbox
                  checked={allSelected}
                  indeterminate={someSelected}
                  onChange={handleSelectAll}
                  size="small"
                  inputProps={{ 'aria-label': 'Select all reports' }}
                />
              </TableCell>

              <TableCell>
                <TableSortLabel
                  active={sortField === 'slugId'}
                  direction={sortField === 'slugId' ? sortDir : 'asc'}
                  onClick={() => handleSort('slugId')}
                >
                  Report ID
                </TableSortLabel>
              </TableCell>

              <TableCell>
                <TableSortLabel
                  active={sortField === 'reportName'}
                  direction={sortField === 'reportName' ? sortDir : 'asc'}
                  onClick={() => handleSort('reportName')}
                >
                  Report Name
                </TableSortLabel>
              </TableCell>

              <TableCell>
                <TableSortLabel
                  active={sortField === 'reportProgram'}
                  direction={sortField === 'reportProgram' ? sortDir : 'asc'}
                  onClick={() => handleSort('reportProgram')}
                >
                  Program
                </TableSortLabel>
              </TableCell>

              <TableCell>
                <TableSortLabel
                  active={sortField === 'usdaCategory'}
                  direction={sortField === 'usdaCategory' ? sortDir : 'asc'}
                  onClick={() => handleSort('usdaCategory')}
                >
                  USDA Category
                </TableSortLabel>
              </TableCell>

              <TableCell>
                <TableSortLabel
                  active={sortField === 'frequency'}
                  direction={sortField === 'frequency' ? sortDir : 'asc'}
                  onClick={() => handleSort('frequency')}
                >
                  Frequency
                </TableSortLabel>
              </TableCell>

              <TableCell>Source URL</TableCell>

              <TableCell>Run Status</TableCell>

              <TableCell>
                <TableSortLabel
                  active={sortField === 'addedDate'}
                  direction={sortField === 'addedDate' ? sortDir : 'asc'}
                  onClick={() => handleSort('addedDate')}
                >
                  Date Added
                </TableSortLabel>
              </TableCell>

              <TableCell align="center">Actions</TableCell>
            </TableRow>
          </TableHead>

          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={COL_COUNT} align="center" sx={{ py: 4 }}>
                  <CircularProgress size={32} />
                </TableCell>
              </TableRow>
            ) : error ? (
              <TableRow>
                <TableCell colSpan={COL_COUNT} align="center" sx={{ py: 4 }}>
                  <Typography variant="body2" color="error">
                    {error}
                  </Typography>
                </TableCell>
              </TableRow>
            ) : filteredReports.length === 0 ? (
              <TableRow>
                <TableCell colSpan={COL_COUNT} align="center" sx={{ py: 4 }}>
                  <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                    No reports match your search.
                  </Typography>
                </TableCell>
              </TableRow>
            ) : (
              filteredReports.map(report => (
                <TableRow
                  key={report.reportId}
                  sx={{ '&:hover': { backgroundColor: '#F7FBFF' }, cursor: 'default' }}
                >
                  <TableCell padding="checkbox">
                    <Checkbox
                      checked={selectedIds.has(report.reportId)}
                      onChange={() => handleToggleRow(report.reportId)}
                      size="small"
                      inputProps={{ 'aria-label': `Select ${report.reportName}` }}
                    />
                  </TableCell>

                  <TableCell>
                    <Typography variant="body2" sx={{ fontWeight: 700 }}>
                      {report.slugNumber}
                    </Typography>
                    <Typography variant="caption">{report.slugId}</Typography>
                  </TableCell>

                  <TableCell>{report.reportName}</TableCell>

                  <TableCell>
                    <ProgramChip program={report.reportProgram} />
                  </TableCell>

                  <TableCell>{report.usdaCategory}</TableCell>

                  <TableCell>
                    <FrequencyChip frequency={report.frequency} />
                  </TableCell>

                  <TableCell>
                    <Link
                      href={report.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      sx={{
                        maxWidth: 200,
                        display: 'inline-block',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                        verticalAlign: 'middle',
                      }}
                    >
                      {report.sourceUrl}
                    </Link>
                  </TableCell>

                  <TableCell>
                    {runStates[report.reportId] ? (
                      <RunStatusChip status={runStates[report.reportId].status} />
                    ) : (
                      <Typography variant="caption" sx={{ color: 'text.disabled' }}>—</Typography>
                    )}
                  </TableCell>

                  <TableCell>
                    {new Date(report.addedDate).toLocaleDateString()}
                  </TableCell>

                  <TableCell align="center">
                    <Tooltip title="Inactivate">
                      <IconButton
                        size="small"
                        onClick={() => onInactivate(report)}
                        sx={{ color: '#F44336' }}
                        aria-label={`Inactivate ${report.reportName}`}
                      >
                        <BlockIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </TableContainer>
    </Box>
  )
}
