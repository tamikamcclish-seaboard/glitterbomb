import { useState, useMemo } from 'react'
import Box from '@mui/material/Box'
import Table from '@mui/material/Table'
import TableBody from '@mui/material/TableBody'
import TableCell from '@mui/material/TableCell'
import TableContainer from '@mui/material/TableContainer'
import TableHead from '@mui/material/TableHead'
import TableRow from '@mui/material/TableRow'
import TableSortLabel from '@mui/material/TableSortLabel'
import Paper from '@mui/material/Paper'
import Stack from '@mui/material/Stack'
import FormControl from '@mui/material/FormControl'
import InputLabel from '@mui/material/InputLabel'
import Select from '@mui/material/Select'
import MenuItem from '@mui/material/MenuItem'
import Typography from '@mui/material/Typography'
import CircularProgress from '@mui/material/CircularProgress'
import { WorkItemRow } from './WorkItemRow'
import type { WorkItemListDto } from '../types/WorkItem'

type SortField = 'risk' | 'title' | 'status' | 'priority' | 'age' | 'activeTime' | 'lastUpdate'
type SortDir = 'asc' | 'desc'

const RISK_BAND_ORDER: Record<string, number> = { Red: 4, Orange: 3, Yellow: 2, Green: 1 }
const PRIORITY_ORDER: Record<string, number> = { High: 3, Medium: 2, Low: 1 }

const FLAG_OPTIONS = [
  { value: '', label: 'All flags' },
  { value: 'Blocked', label: '⛔ Blocked' },
  { value: 'DecayDelegation', label: '⚠ Decay' },
  { value: 'OverdueOnHold', label: '⏱ Overdue Hold' },
]

const STATUS_OPTIONS = [
  'New', 'Active', 'Delegated', 'Blocked', 'On Hold', 'Waiting', 'Completed', 'Cancelled',
]

const PRIORITY_OPTIONS = ['High', 'Medium', 'Low']

function riskScore(item: WorkItemListDto): number {
  let s = 0
  if (item.riskFlags.includes('Blocked'))         s += 1000
  if (item.riskFlags.includes('DecayDelegation')) s += 500
  if (item.riskFlags.includes('OverdueOnHold'))   s += 400
  s += RISK_BAND_ORDER[item.agingBand] ?? 0
  s += PRIORITY_ORDER[item.priority] ?? 0
  return s
}

export interface WorkItemTableProps {
  items: WorkItemListDto[]
  loading?: boolean
  /** Override status filter (e.g. from parent page) */
  fixedStatus?: string
  /** Extra columns appended after Flags */
  extraColumns?: React.ReactNode
  /** Extra cell content per row, receives item */
  extraCells?: (item: WorkItemListDto) => React.ReactNode
  onRowClick?: (item: WorkItemListDto) => void
  showDueDate?: boolean
}

export function WorkItemTable({
  items,
  loading,
  fixedStatus,
  extraColumns,
  extraCells,
  onRowClick,
  showDueDate,
}: WorkItemTableProps) {
  const [statusFilter, setStatusFilter] = useState(fixedStatus ?? '')
  const [priorityFilter, setPriorityFilter] = useState('')
  const [flagFilter, setFlagFilter] = useState('')
  const [sortField, setSortField] = useState<SortField>('risk')
  const [sortDir, setSortDir] = useState<SortDir>('desc')

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'))
    } else {
      setSortField(field)
      setSortDir('desc')
    }
  }

  const filtered = useMemo(() => {
    let result = items
    if (statusFilter) result = result.filter((i) => i.status === statusFilter)
    if (priorityFilter) result = result.filter((i) => i.priority === priorityFilter)
    if (flagFilter) result = result.filter((i) => i.riskFlags.includes(flagFilter as never))
    return result
  }, [items, statusFilter, priorityFilter, flagFilter])

  const sorted = useMemo(() => {
    const dir = sortDir === 'desc' ? -1 : 1
    return [...filtered].sort((a, b) => {
      switch (sortField) {
        case 'risk':        return dir * (riskScore(b) - riskScore(a))
        case 'title':       return dir * a.title.localeCompare(b.title)
        case 'status':      return dir * a.status.localeCompare(b.status)
        case 'priority':    return dir * ((PRIORITY_ORDER[b.priority] ?? 0) - (PRIORITY_ORDER[a.priority] ?? 0))
        case 'age':         return dir * (a.totalLifecycleDays - b.totalLifecycleDays)
        case 'activeTime':  return dir * (a.totalActiveTimeDays - b.totalActiveTimeDays)
        case 'lastUpdate':  return dir * ((a.daysSinceLastUpdate ?? 9999) - (b.daysSinceLastUpdate ?? 9999))
        default:            return 0
      }
    })
  }, [filtered, sortField, sortDir])

  const SortCell = ({ field, label, align }: { field: SortField; label: string; align?: 'right' }) => (
    <TableCell align={align}>
      <TableSortLabel
        active={sortField === field}
        direction={sortField === field ? sortDir : 'desc'}
        onClick={() => handleSort(field)}
      >
        {label}
      </TableSortLabel>
    </TableCell>
  )

  return (
    <Box>
      {/* Filter bar — hidden when fixedStatus is provided externally */}
      {!fixedStatus && (
        <Stack direction="row" spacing={1.5} sx={{ mb: 2, flexWrap: 'wrap', gap: 1 }}>
          <FormControl size="small" sx={{ minWidth: 130 }}>
            <InputLabel>Status</InputLabel>
            <Select value={statusFilter} label="Status" onChange={(e) => setStatusFilter(e.target.value)}>
              <MenuItem value="">All statuses</MenuItem>
              {STATUS_OPTIONS.map((s) => <MenuItem key={s} value={s}>{s}</MenuItem>)}
            </Select>
          </FormControl>

          <FormControl size="small" sx={{ minWidth: 120 }}>
            <InputLabel>Priority</InputLabel>
            <Select value={priorityFilter} label="Priority" onChange={(e) => setPriorityFilter(e.target.value)}>
              <MenuItem value="">All priorities</MenuItem>
              {PRIORITY_OPTIONS.map((p) => <MenuItem key={p} value={p}>{p}</MenuItem>)}
            </Select>
          </FormControl>

          <FormControl size="small" sx={{ minWidth: 140 }}>
            <InputLabel>Risk Flag</InputLabel>
            <Select value={flagFilter} label="Risk Flag" onChange={(e) => setFlagFilter(e.target.value)}>
              {FLAG_OPTIONS.map((f) => <MenuItem key={f.value} value={f.value}>{f.label}</MenuItem>)}
            </Select>
          </FormControl>
        </Stack>
      )}

      {loading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
          <CircularProgress />
        </Box>
      ) : (
        <Paper variant="outlined" sx={{ borderRadius: 2, overflow: 'hidden' }}>
          <TableContainer>
            <Table size="small" aria-label="work items">
              <TableHead sx={{ bgcolor: '#f5f7fa' }}>
                <TableRow>
                  <SortCell field="title" label="Title" />
                  <SortCell field="status" label="Status" />
                  <SortCell field="priority" label="Priority" />
                  <TableCell>Assignee</TableCell>
                  <SortCell field="age" label="Age" align="right" />
                  <SortCell field="activeTime" label="Active" align="right" />
                  <SortCell field="lastUpdate" label="Last Update" align="right" />
                  <TableCell>Flags</TableCell>
                  {showDueDate && <TableCell>Due Date</TableCell>}
                  {extraColumns}
                </TableRow>
              </TableHead>
              <TableBody>
                {sorted.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={8} align="center" sx={{ py: 6 }}>
                      <Typography variant="body2" color="text.secondary">
                        No items match the current filters.
                      </Typography>
                    </TableCell>
                  </TableRow>
                ) : (
                  sorted.map((item) => (
                    <WorkItemRow
                      key={item.id}
                      item={item}
                      onClick={onRowClick}
                      showDueDate={showDueDate}
                      extraCells={extraCells?.(item)}
                    />
                  ))
                )}
              </TableBody>
            </Table>
          </TableContainer>
          {sorted.length > 0 && (
            <Box sx={{ px: 2, py: 1, borderTop: '1px solid', borderColor: 'divider' }}>
              <Typography variant="caption" color="text.secondary">
                Showing {sorted.length} of {items.length} items
              </Typography>
            </Box>
          )}
        </Paper>
      )}
    </Box>
  )
}
