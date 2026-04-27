import { useState, useMemo } from 'react'
import {
  Box,
  Checkbox,
  Chip,
  CircularProgress,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material'
import { InactiveReportView, ReportFrequency, ReportProgram } from '../types/reports'

interface InactiveTableProps {
  reports: InactiveReportView[]
  loading: boolean
  error: string | null
  selectedIds: Set<string>
  onSelectionChange: (ids: Set<string>) => void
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

const COL_COUNT = 10

export default function InactiveTable({
  reports,
  loading,
  error,
  selectedIds,
  onSelectionChange,
}: InactiveTableProps) {
  const [searchTerm, setSearchTerm] = useState('')

  const filteredReports = useMemo(() => {
    const term = searchTerm.toLowerCase()
    if (!term) return reports
    return reports.filter(
      r =>
        r.reportName.toLowerCase().includes(term) ||
        r.usdaCategory.toLowerCase().includes(term) ||
        r.slugId.toLowerCase().includes(term)
    )
  }, [reports, searchTerm])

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

  return (
    <Box>
      <Box sx={{ mb: 2 }}>
        <TextField
          size="small"
          placeholder="Search by name, category, or ID…"
          value={searchTerm}
          onChange={e => setSearchTerm(e.target.value)}
          sx={{ width: 360 }}
          inputProps={{ 'aria-label': 'Search inactive reports' }}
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
                  inputProps={{ 'aria-label': 'Select all inactive reports' }}
                />
              </TableCell>
              <TableCell>Report ID</TableCell>
              <TableCell>Report Name</TableCell>
              <TableCell>Program</TableCell>
              <TableCell>USDA Category</TableCell>
              <TableCell>Frequency</TableCell>
              <TableCell>Data Range</TableCell>
              <TableCell>Inactivated By</TableCell>
              <TableCell>Reason</TableCell>
              <TableCell>Status</TableCell>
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
                    No inactive reports match your search.
                  </Typography>
                </TableCell>
              </TableRow>
            ) : (
              filteredReports.map(report => {
                const startDate = new Date(report.dataStartDate).toLocaleDateString()
                const endDate = new Date(report.inactivation.inactivatedDate).toLocaleDateString()
                return (
                  <TableRow
                    key={report.reportId}
                    sx={{ '&:hover': { backgroundColor: '#FFF8F8' }, cursor: 'default' }}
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
                      <Box sx={{ lineHeight: 1.6 }}>
                        <Typography variant="body2">{startDate}</Typography>
                        <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                          — {endDate}
                        </Typography>
                      </Box>
                    </TableCell>

                    <TableCell>{report.inactivation.inactivatedByDisplayName}</TableCell>

                    <TableCell>
                      <Tooltip title={report.inactivation.reason}>
                        <Typography noWrap sx={{ maxWidth: 200 }}>
                          {report.inactivation.reason}
                        </Typography>
                      </Tooltip>
                    </TableCell>

                    <TableCell>
                      <Chip
                        label="Inactive"
                        size="small"
                        sx={{ backgroundColor: '#FFEBEE', color: '#C62828', fontWeight: 700, fontSize: '0.75rem' }}
                      />
                    </TableCell>
                  </TableRow>
                )
              })
            )}
          </TableBody>
        </Table>
      </TableContainer>
    </Box>
  )
}
