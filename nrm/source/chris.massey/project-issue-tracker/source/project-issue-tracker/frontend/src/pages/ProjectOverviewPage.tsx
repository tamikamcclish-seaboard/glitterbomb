import { useState, useMemo } from 'react'
import { useParams, useNavigate, useSearchParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  FormControl,
  InputLabel,
  MenuItem,
  Paper,
  Select,
  Typography,
} from '@mui/material'
import { useSession } from '../store/SessionContext'
import { useUser } from '../auth/UserContext'
import { projectService } from '../services/projectService'
import { issueService, type IssueFilter } from '../services/issueService'
import IssueFilters from '../components/issues/IssueFilters'
import IssueTable, { type SortField, type SortDir } from '../components/issues/IssueTable'

const MILESTONE_STATUS_COLOR: Record<string, string> = {
  OnTrack: '#388E3C',
  AtRisk: '#F57C00',
  Blocked: '#E53935',
  Completed: '#757575',
}

function formatDate(value?: string) {
  if (!value) return '—'
  return new Date(value).toLocaleDateString()
}

export default function ProjectOverviewPage() {
  const { code } = useParams<{ code?: string }>()
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const { activeRole } = useSession()
  const { user } = useUser()
  const canCreateIssue = activeRole === 'Admin' || activeRole === 'Member'

  const [sortField, setSortField] = useState<SortField>('issueNumber')
  const [sortDir, setSortDir] = useState<SortDir>('asc')

  // Load all projects for the selector
  const { data: projects = [], isLoading: projectsLoading } = useQuery({
    queryKey: ['projects'],
    queryFn: projectService.getProjects,
  })

  // Auto-navigate to first project when no code in URL
  const selectedCode = code ?? projects[0]?.projectCode

  // When projects load and no code in URL, redirect to first project
  useMemo(() => {
    if (!code && projects.length > 0) {
      navigate(`/project/${projects[0].projectCode}`, { replace: true })
    }
  }, [code, projects, navigate])

  // Load selected project detail
  const { data: project, isLoading: projectLoading } = useQuery({
    queryKey: ['project', selectedCode],
    queryFn: () => projectService.getProjectByCode(selectedCode!),
    enabled: !!selectedCode,
  })

  // Build filter from URL search params
  const milestoneIdParam = searchParams.get('milestoneId')
  const filter: IssueFilter = {
    status: searchParams.get('status') || undefined,
    severity: searchParams.get('severity') || undefined,
    priority: searchParams.get('priority') || undefined,
    category: searchParams.get('category') || undefined,
    milestoneId: milestoneIdParam ? Number(milestoneIdParam) : undefined,
    search: searchParams.get('search') || undefined,
  }

  const { data: issues = [], isLoading: issuesLoading, error: issuesError } = useQuery({
    queryKey: ['issues', project?.id, filter],
    queryFn: () => issueService.getIssues(project!.id, filter),
    enabled: !!project?.id,
  })

  const sorted = useMemo(() => {
    return [...issues].sort((a, b) => {
      const aVal = a[sortField] ?? ''
      const bVal = b[sortField] ?? ''
      let result: number
      if (typeof aVal === 'number' && typeof bVal === 'number') {
        result = aVal - bVal
      } else {
        result = String(aVal).localeCompare(String(bVal))
      }
      return sortDir === 'asc' ? result : -result
    })
  }, [issues, sortField, sortDir])

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDir(prev => (prev === 'asc' ? 'desc' : 'asc'))
    } else {
      setSortField(field)
      setSortDir('asc')
    }
  }

  const myIssueCount = issues.filter(i => i.assigneeUpn === user?.upn).length

  if (projectsLoading) {
    return (
      <Box display="flex" justifyContent="center" py={10}>
        <CircularProgress />
      </Box>
    )
  }

  if (projects.length === 0) {
    return (
      <Box sx={{ p: 3 }}>
        <Alert severity="info">No projects found. Create a project first.</Alert>
      </Box>
    )
  }

  return (
    <Box sx={{ p: 3 }}>
      {/* ── Project Selector ── */}
      <FormControl size="small" sx={{ minWidth: 320, mb: 3 }}>
        <InputLabel>Project</InputLabel>
        <Select
          label="Project"
          value={selectedCode ?? ''}
          onChange={e => navigate(`/project/${e.target.value}`)}
        >
          {projects.map(p => (
            <MenuItem key={p.projectCode} value={p.projectCode}>
              {p.projectCode} — {p.name}
            </MenuItem>
          ))}
        </Select>
      </FormControl>

      {/* ── Project Metadata Card ── */}
      {projectLoading && <CircularProgress size={24} />}
      {project && (
        <Paper variant="outlined" sx={{ p: 2.5, mb: 3, bgcolor: '#fafafa' }}>
          <Box display="flex" flexWrap="wrap" gap={4}>
            {/* Column 1 */}
            <Box sx={{ minWidth: 220 }}>
              <Box mb={0.5}>
                <Typography component="span" variant="body2" color="text.secondary">Name: </Typography>
                <Typography component="span" variant="body2" fontWeight={600}>{project.name}</Typography>
              </Box>
              <Box mb={0.5}>
                <Typography component="span" variant="body2" color="text.secondary">Project Manager: </Typography>
                <Typography component="span" variant="body2" fontWeight={600}>{project.projectManagerUpn ?? '—'}</Typography>
              </Box>
              <Box mb={0.5}>
                <Typography component="span" variant="body2" color="text.secondary">Status: </Typography>
                <Typography component="span" variant="body2" fontWeight={600}>{project.status}</Typography>
              </Box>
            </Box>

            {/* Column 2 */}
            <Box sx={{ minWidth: 180 }}>
              <Box mb={0.5}>
                <Typography component="span" variant="body2" color="text.secondary">Start Date: </Typography>
                <Typography component="span" variant="body2">{formatDate(project.startDate)}</Typography>
              </Box>
              <Box mb={0.5}>
                <Typography component="span" variant="body2" color="text.secondary">Target End: </Typography>
                <Typography component="span" variant="body2">{formatDate(project.targetEndDate)}</Typography>
              </Box>
            </Box>

            {/* Column 3 — stats */}
            <Box sx={{ minWidth: 160 }}>
              <Box mb={0.5}>
                <Typography component="span" variant="body2" color="text.secondary">Open Issues: </Typography>
                <Typography component="span" variant="body2" fontWeight={600}>{issues.filter(i => i.status === 'Open' || i.status === 'InProgress').length}</Typography>
              </Box>
              <Box mb={0.5}>
                <Typography component="span" variant="body2" color="text.secondary">My Issues: </Typography>
                <Typography component="span" variant="body2" fontWeight={600}>{myIssueCount}</Typography>
              </Box>
            </Box>
          </Box>

          {/* Milestone bubbles */}
          {project.milestones.length > 0 && (
            <Box display="flex" flexWrap="wrap" gap={1} mt={1.5}>
              {project.milestones.map(m => (
                <Box key={m.id} display="flex" alignItems="center" gap={0.5}>
                  <Box
                    sx={{
                      width: 10, height: 10, borderRadius: '50%',
                      bgcolor: MILESTONE_STATUS_COLOR[m.status] ?? '#757575',
                    }}
                  />
                  <Typography variant="body2" fontWeight={600}>{m.name}</Typography>
                  <Typography variant="body2" color="text.secondary" sx={{ fontSize: '0.78rem' }}>({m.status})</Typography>
                </Box>
              ))}
            </Box>
          )}
        </Paper>
      )}

      {/* ── Issues Section ── */}
      <Box display="flex" alignItems="center" justifyContent="space-between" mb={1.5}>
        <Typography variant="h6">Issues</Typography>
        {canCreateIssue && selectedCode && (
          <Button
            variant="contained"
            size="small"
            onClick={() => navigate('/projects/' + selectedCode + '/issues/new?returnTo=project')}
          >
            + New Issue
          </Button>
        )}
      </Box>

      <IssueFilters milestones={project?.projectCode === selectedCode ? (project?.milestones ?? []) : []} />

      {issuesLoading && (
        <Box display="flex" justifyContent="center" py={4}>
          <CircularProgress />
        </Box>
      )}
      {issuesError && (
        <Alert severity="error">
          {issuesError instanceof Error ? issuesError.message : 'Failed to load issues.'}
        </Alert>
      )}
      {!issuesLoading && !issuesError && (
        <IssueTable
          issues={sorted}
          code={selectedCode ?? ''}
          sortField={sortField}
          sortDir={sortDir}
          onSort={handleSort}
        />
      )}
    </Box>
  )
}