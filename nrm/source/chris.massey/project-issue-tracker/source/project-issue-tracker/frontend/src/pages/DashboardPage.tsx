import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import {
  Box,
  Chip,
  CircularProgress,
  FormControl,
  Grid,
  InputLabel,
  MenuItem,
  Paper,
  Select,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TableSortLabel,
  Typography,
} from '@mui/material'
import { useUser } from '../auth/UserContext'
import { projectService } from '../services/projectService'
import { issueService } from '../services/issueService'
import { milestoneService } from '../services/milestoneService'
import type { MilestoneDetail } from '../services/milestoneService'

type MilestoneStatus = 'OnTrack' | 'AtRisk' | 'Blocked' | 'Completed'

const MILESTONE_STATUS_COLOR: Record<MilestoneStatus, 'success' | 'warning' | 'error' | 'default'> = {
  OnTrack: 'success',
  AtRisk: 'warning',
  Blocked: 'error',
  Completed: 'default',
}

function milestoneStatusColor(status: string): 'success' | 'warning' | 'error' | 'default' {
  return MILESTONE_STATUS_COLOR[status as MilestoneStatus] ?? 'default'
}

type IssueSortField = 'issueNumber' | 'title' | 'project' | 'status' | 'severity' | 'assigneeUpn' | 'createdDate'

export default function DashboardPage() {
  const navigate = useNavigate()
  const { user } = useUser()
  const userUpn = user?.upn ?? ''

  const [selectedProjectId, setSelectedProjectId] = useState<number>(0)
  const [issueSortField, setIssueSortField] = useState<IssueSortField>('createdDate')
  const [issueSortDir, setIssueSortDir] = useState<'asc' | 'desc'>('desc')
  const [filterMyIssues, setFilterMyIssues] = useState<boolean>(false)

  const { data: projects = [] } = useQuery({
    queryKey: ['projects'],
    queryFn: () => projectService.getProjects(),
  })

  const { data: issues = [], isLoading: issuesLoading } = useQuery({
    queryKey: ['dashboard-issues', selectedProjectId],
    queryFn: async () => {
      if (selectedProjectId === 0) {
        const all = await Promise.all(projects.map(p => issueService.getIssues(p.id, {})))
        return all.flat()
      }
      return issueService.getIssues(selectedProjectId, {})
    },
    enabled: projects.length > 0,
  })

  const { data: milestones = [], isLoading: milestonesLoading } = useQuery({
    queryKey: ['dashboard-milestones', selectedProjectId],
    queryFn: async () => {
      if (selectedProjectId === 0) {
        const all = await Promise.all(
          projects.map(p => milestoneService.getByProject(p.id)),
        )
        return all.flat()
      }
      return milestoneService.getByProject(selectedProjectId)
    },
    enabled: projects.length > 0,
  })

  const projectMap = new Map(projects.map(p => [p.id, p]))

  function getProjectCode(projectId: number): string {
    return projectMap.get(projectId)?.projectCode ?? String(projectId)
  }

  function handleIssueSort(field: IssueSortField) {
    if (field === issueSortField) {
      setIssueSortDir(d => (d === 'asc' ? 'desc' : 'asc'))
    } else {
      setIssueSortField(field)
      setIssueSortDir('asc')
    }
  }

  // Stat card computations
  const openIssues = issues.filter(i => i.status === 'Open' || i.status === 'InProgress').length
  const blockedMilestones = milestones.filter(
    m => m.status === 'Blocked' || m.status === 'AtRisk',
  ).length
  const myIssues = issues.filter(i => i.assigneeUpn === userUpn).length

  const sortedIssues = [...issues].sort((a, b) => {
    let aVal: string | number
    let bVal: string | number
    switch (issueSortField) {
      case 'issueNumber':
        aVal = a.issueNumber; bVal = b.issueNumber; break
      case 'title':
        aVal = a.title.toLowerCase(); bVal = b.title.toLowerCase(); break
      case 'project':
        aVal = getProjectCode(a.projectId).toLowerCase(); bVal = getProjectCode(b.projectId).toLowerCase(); break
      case 'status':
        aVal = a.status.toLowerCase(); bVal = b.status.toLowerCase(); break
      case 'severity':
        aVal = a.severity.toLowerCase(); bVal = b.severity.toLowerCase(); break
      case 'assigneeUpn':
        aVal = (a.assigneeUpn ?? '').toLowerCase(); bVal = (b.assigneeUpn ?? '').toLowerCase(); break
      case 'createdDate':
      default:
        aVal = new Date(a.createdDate).getTime(); bVal = new Date(b.createdDate).getTime(); break
    }
    if (aVal < bVal) return issueSortDir === 'asc' ? -1 : 1
    if (aVal > bVal) return issueSortDir === 'asc' ? 1 : -1
    return 0
  })


  const visibleIssues = filterMyIssues ? sortedIssues.filter(i => i.assigneeUpn === userUpn) : sortedIssues
  // Sort milestones: non-Completed first, Completed at bottom
  const sortedMilestones: MilestoneDetail[] = [...milestones].sort((a, b) => {
    if (a.status === 'Completed' && b.status !== 'Completed') return 1
    if (a.status !== 'Completed' && b.status === 'Completed') return -1
    return 0
  })

  const isLoading = issuesLoading || milestonesLoading

  return (
    <Box sx={{ p: 3, maxWidth: 'var(--content-max-width)', mx: 'auto' }}>
      <Typography variant="h4" mb={3}>
        Dashboard
      </Typography>

      {/* Project Selector */}
      <FormControl sx={{ mb: 3, minWidth: 240 }} size="small">
        <InputLabel>Project</InputLabel>
        <Select
          label="Project"
          value={selectedProjectId}
          onChange={e => setSelectedProjectId(Number(e.target.value))}
        >
          <MenuItem value={0}>All</MenuItem>
          {projects.map(p => (
            <MenuItem key={p.id} value={p.id}>
              {p.name} ({p.projectCode})
            </MenuItem>
          ))}
        </Select>
      </FormControl>

      {/* Stat Cards */}
      <Grid container spacing={3} mb={3}>
        <Grid size={{ xs: 12, sm: 4 }}>
          <Paper sx={{ p: 3, textAlign: 'center' }}>
            <Typography variant="h3" color="primary">
              {openIssues}
            </Typography>
            <Typography variant="subtitle1">Open Issues</Typography>
          </Paper>
        </Grid>
        <Grid size={{ xs: 12, sm: 4 }}>
          <Paper sx={{ p: 3, textAlign: 'center' }}>
            <Typography variant="h3" color="error">
              {blockedMilestones}
            </Typography>
            <Typography variant="subtitle1">Blocked / At-Risk Milestones</Typography>
          </Paper>
        </Grid>
        <Grid size={{ xs: 12, sm: 4 }}>
          <Paper
            sx={{
              p: 3,
              textAlign: 'center',
              cursor: 'pointer',
              outline: filterMyIssues ? '2px solid' : 'none',
              outlineColor: 'secondary.main',
              '&:hover': { bgcolor: 'action.hover' },
            }}
            onClick={() => setFilterMyIssues(v => !v)}
          >
            <Typography variant="h3" color="secondary">
              {myIssues}
            </Typography>
            <Typography variant="subtitle1">
              My Issues{filterMyIssues ? ' — showing' : ''}
            </Typography>
          </Paper>
        </Grid>
      </Grid>

      {isLoading && <CircularProgress sx={{ display: 'block', mx: 'auto', my: 4 }} />}

      {!isLoading && (
        <>
          {/* Recent Issues */}
          <Typography variant="h5" mb={1}>
            Recent Issues{filterMyIssues ? ' (My Issues)' : ''}
          </Typography>
          <Paper sx={{ maxHeight: 380, overflow: 'auto', mb: 4 }}>
            <Table size="small" stickyHeader>
              <TableHead>
                <TableRow>
                  <TableCell sx={{ width: 60 }}>
                    <TableSortLabel
                      active={issueSortField === 'issueNumber'}
                      direction={issueSortField === 'issueNumber' ? issueSortDir : 'asc'}
                      onClick={() => handleIssueSort('issueNumber')}
                    >#</TableSortLabel>
                  </TableCell>
                  <TableCell>
                    <TableSortLabel
                      active={issueSortField === 'title'}
                      direction={issueSortField === 'title' ? issueSortDir : 'asc'}
                      onClick={() => handleIssueSort('title')}
                    >Title</TableSortLabel>
                  </TableCell>
                  <TableCell>
                    <TableSortLabel
                      active={issueSortField === 'project'}
                      direction={issueSortField === 'project' ? issueSortDir : 'asc'}
                      onClick={() => handleIssueSort('project')}
                    >Project</TableSortLabel>
                  </TableCell>
                  <TableCell>
                    <TableSortLabel
                      active={issueSortField === 'status'}
                      direction={issueSortField === 'status' ? issueSortDir : 'asc'}
                      onClick={() => handleIssueSort('status')}
                    >Status</TableSortLabel>
                  </TableCell>
                  <TableCell>
                    <TableSortLabel
                      active={issueSortField === 'severity'}
                      direction={issueSortField === 'severity' ? issueSortDir : 'asc'}
                      onClick={() => handleIssueSort('severity')}
                    >Severity</TableSortLabel>
                  </TableCell>
                  <TableCell>
                    <TableSortLabel
                      active={issueSortField === 'assigneeUpn'}
                      direction={issueSortField === 'assigneeUpn' ? issueSortDir : 'asc'}
                      onClick={() => handleIssueSort('assigneeUpn')}
                    >Assigned To</TableSortLabel>
                  </TableCell>
                  <TableCell>
                    <TableSortLabel
                      active={issueSortField === 'createdDate'}
                      direction={issueSortField === 'createdDate' ? issueSortDir : 'asc'}
                      onClick={() => handleIssueSort('createdDate')}
                    >Created</TableSortLabel>
                  </TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {visibleIssues.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} align="center">
                      No issues
                    </TableCell>
                  </TableRow>
                ) : (
                  visibleIssues.map(issue => (
                    <TableRow
                      key={issue.id}
                      hover
                      sx={{ cursor: 'pointer' }}
                      onClick={() =>
                        navigate(
                          `/projects/${getProjectCode(issue.projectId)}/issues/number/${issue.issueNumber}`,
                        )
                      }
                    >
                      <TableCell>{issue.issueNumber}</TableCell>
                      <TableCell>{issue.title}</TableCell>
                      <TableCell>{getProjectCode(issue.projectId)}</TableCell>
                      <TableCell>{issue.status}</TableCell>
                      <TableCell>{issue.severity}</TableCell>
                      <TableCell>{issue.assigneeUpn ?? '—'}</TableCell>
                      <TableCell>{issue.createdDate.slice(0, 10)}</TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </Paper>          {/* Milestone Health */}
          <Typography variant="h5" mb={1}>
            Milestone Health
          </Typography>
          <Paper sx={{ overflow: 'auto' }}>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Name</TableCell>
                  <TableCell>Project</TableCell>
                  <TableCell>Status</TableCell>
                  <TableCell>Due Date</TableCell>
                  <TableCell>Open Issues</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {sortedMilestones.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} align="center">
                      No milestones
                    </TableCell>
                  </TableRow>
                ) : (
                  sortedMilestones.map(m => (
                    <TableRow
                      key={m.id}
                      hover
                      sx={{ cursor: 'pointer' }}
                      onClick={() =>
                        navigate(`/projects/${getProjectCode(m.projectId)}/milestones`)
                      }
                    >
                      <TableCell>{m.name}</TableCell>
                      <TableCell>{getProjectCode(m.projectId)}</TableCell>
                      <TableCell>
                        <Chip
                          label={m.status}
                          color={milestoneStatusColor(m.status)}
                          size="small"
                        />
                      </TableCell>
                      <TableCell>{m.targetDate ? m.targetDate.slice(0, 10) : '—'}</TableCell>
                      <TableCell>{m.openLinkedIssueCount}</TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </Paper>


        </>
      )}
    </Box>
  )
}
