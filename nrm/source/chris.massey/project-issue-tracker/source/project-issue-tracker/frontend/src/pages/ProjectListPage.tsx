import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  IconButton,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TableSortLabel,
  Typography,
} from '@mui/material';
import AssessmentIcon from '@mui/icons-material/Assessment';
import EditIcon from '@mui/icons-material/Edit';
import { useSession } from '../store/SessionContext';
import { projectService, type ProjectSummary } from '../services/projectService';

type SortField = keyof Pick<
  ProjectSummary,
  'projectCode' | 'name' | 'status' | 'projectManagerUpn' | 'startDate' | 'targetEndDate' | 'openIssueCount'
>;

type SortDir = 'asc' | 'desc';

const STATUS_CHIP_COLOR: Record<string, 'default' | 'success' | 'warning' | 'primary' | 'error'> = {
  Planning: 'default',
  Active: 'success',
  OnHold: 'warning',
  Completed: 'primary',
  Cancelled: 'error',
};

function formatDate(value?: string): string {
  if (!value) return '—';
  return new Date(value).toLocaleDateString();
}

function compare(a: ProjectSummary, b: ProjectSummary, field: SortField, dir: SortDir): number {
  const aVal = a[field] ?? '';
  const bVal = b[field] ?? '';
  let result: number;
  if (typeof aVal === 'number' && typeof bVal === 'number') {
    result = aVal - bVal;
  } else {
    result = String(aVal).localeCompare(String(bVal));
  }
  return dir === 'asc' ? result : -result;
}

export default function ProjectListPage() {
  const navigate = useNavigate();
  const { activeRole } = useSession();
  const isAdmin = activeRole === 'Admin';

  const [sortField, setSortField] = useState<SortField>('projectCode');
  const [sortDir, setSortDir] = useState<SortDir>('asc');

  const { data, isLoading, error } = useQuery({
    queryKey: ['projects'],
    queryFn: projectService.getProjects,
  });

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDir(prev => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortDir('asc');
    }
  };

  const sorted = data ? [...data].sort((a, b) => compare(a, b, sortField, sortDir)) : [];

  return (
    <Box sx={{ p: 3, maxWidth: 'var(--content-max-width)', mx: 'auto' }}>
      <Box display="flex" alignItems="center" justifyContent="space-between" mb={3}>
        <Typography variant="h4">Projects</Typography>
        {isAdmin && (
          <Button variant="contained" onClick={() => navigate('/projects/new')}>
            New Project
          </Button>
        )}
      </Box>

      {isLoading && (
        <Box display="flex" justifyContent="center" py={6}>
          <CircularProgress />
        </Box>
      )}

      {error && (
        <Alert severity="error">
          {error instanceof Error ? error.message : 'Failed to load projects.'}
        </Alert>
      )}

      {!isLoading && !error && (
        <TableContainer component={Paper}>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>
                  <TableSortLabel
                    active={sortField === 'projectCode'}
                    direction={sortField === 'projectCode' ? sortDir : 'asc'}
                    onClick={() => handleSort('projectCode')}
                  >
                    Code
                  </TableSortLabel>
                </TableCell>
                <TableCell>
                  <TableSortLabel
                    active={sortField === 'name'}
                    direction={sortField === 'name' ? sortDir : 'asc'}
                    onClick={() => handleSort('name')}
                  >
                    Name
                  </TableSortLabel>
                </TableCell>
                <TableCell>
                  <TableSortLabel
                    active={sortField === 'status'}
                    direction={sortField === 'status' ? sortDir : 'asc'}
                    onClick={() => handleSort('status')}
                  >
                    Status
                  </TableSortLabel>
                </TableCell>
                <TableCell>Team(s)</TableCell>
                <TableCell>
                  <TableSortLabel
                    active={sortField === 'projectManagerUpn'}
                    direction={sortField === 'projectManagerUpn' ? sortDir : 'asc'}
                    onClick={() => handleSort('projectManagerUpn')}
                  >
                    PM
                  </TableSortLabel>
                </TableCell>
                <TableCell>
                  <TableSortLabel
                    active={sortField === 'startDate'}
                    direction={sortField === 'startDate' ? sortDir : 'asc'}
                    onClick={() => handleSort('startDate')}
                  >
                    Start
                  </TableSortLabel>
                </TableCell>
                <TableCell>
                  <TableSortLabel
                    active={sortField === 'targetEndDate'}
                    direction={sortField === 'targetEndDate' ? sortDir : 'asc'}
                    onClick={() => handleSort('targetEndDate')}
                  >
                    Target End
                  </TableSortLabel>
                </TableCell>
                <TableCell align="right">
                  <TableSortLabel
                    active={sortField === 'openIssueCount'}
                    direction={sortField === 'openIssueCount' ? sortDir : 'asc'}
                    onClick={() => handleSort('openIssueCount')}
                  >
                    Open Issues
                  </TableSortLabel>
                </TableCell>
                <TableCell align="center">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {sorted.map(row => (
                <TableRow key={row.id} hover>
                  <TableCell>{row.projectCode}</TableCell>
                  <TableCell>
                    <Box
                      component="span"
                      sx={{
                        cursor: 'pointer',
                        color: 'primary.main',
                        '&:hover': { textDecoration: 'underline' },
                      }}
                      onClick={() => navigate(`/projects/${row.projectCode}/issues`)}
                    >
                      {row.name}
                    </Box>
                  </TableCell>
                  <TableCell>
                    <Chip
                      label={row.status}
                      color={STATUS_CHIP_COLOR[row.status] ?? 'default'}
                      size="small"
                    />
                  </TableCell>
                  <TableCell>{row.teamNames.join(', ') || '—'}</TableCell>
                  <TableCell>{row.projectManagerUpn ?? '—'}</TableCell>
                  <TableCell>{formatDate(row.startDate)}</TableCell>
                  <TableCell>{formatDate(row.targetEndDate)}</TableCell>
                  <TableCell align="right">{row.openIssueCount}</TableCell>
                  <TableCell align="center">
                    <IconButton
                      size="small"
                      aria-label={`Reports for ${row.name}`}
                      onClick={() => navigate(`/projects/${row.projectCode}/reports`)}
                    >
                      <AssessmentIcon fontSize="small" />
                    </IconButton>
                    {isAdmin && (
                      <IconButton
                        size="small"
                        aria-label={`Edit ${row.name}`}
                        onClick={() => navigate(`/projects/${row.projectCode}/setup`)}
                      >
                        <EditIcon fontSize="small" />
                      </IconButton>
                    )}
                  </TableCell>
                </TableRow>
              ))}
              {sorted.length === 0 && (
                <TableRow>
                  <TableCell colSpan={9} align="center" sx={{ py: 4 }}>
                    <Typography variant="body2" color="text.secondary">
                      No projects found.
                    </Typography>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </TableContainer>
      )}
    </Box>
  );
}
