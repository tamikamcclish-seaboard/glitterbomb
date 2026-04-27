import { useState } from 'react';
import { useParams, useSearchParams, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Typography,
} from '@mui/material';
import { useSession } from '../store/SessionContext';
import { projectService } from '../services/projectService';
import { issueService, type IssueFilter } from '../services/issueService';
import IssueFilters from '../components/issues/IssueFilters';
import IssueTable, { type SortField, type SortDir } from '../components/issues/IssueTable';

export default function IssueListPage() {
  const { code } = useParams<{ code: string }>();
  const navigate = useNavigate();
  const { activeRole } = useSession();
  const [searchParams] = useSearchParams();

  const [sortField, setSortField] = useState<SortField>('issueNumber');
  const [sortDir, setSortDir] = useState<SortDir>('asc');

  const canCreateIssue = activeRole === 'Admin' || activeRole === 'Member';

  const { data: project, isLoading: projectLoading, error: projectError } = useQuery({
    queryKey: ['project', code],
    queryFn: () => projectService.getProjectByCode(code!),
    enabled: !!code,
  });

  const filter: IssueFilter = {
    status: searchParams.get('status') || undefined,
    severity: searchParams.get('severity') || undefined,
    priority: searchParams.get('priority') || undefined,
    category: searchParams.get('category') || undefined,
    search: searchParams.get('search') || undefined,
  };

  const { data: issues, isLoading: issuesLoading, error: issuesError } = useQuery({
    queryKey: ['issues', project?.id, filter],
    queryFn: () => issueService.getIssues(project!.id, filter),
    enabled: !!project?.id,
  });

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDir(prev => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortDir('asc');
    }
  };

  const sorted = issues
    ? [...issues].sort((a, b) => {
        const aVal = a[sortField] ?? '';
        const bVal = b[sortField] ?? '';
        let result: number;
        if (typeof aVal === 'number' && typeof bVal === 'number') {
          result = aVal - bVal;
        } else {
          result = String(aVal).localeCompare(String(bVal));
        }
        return sortDir === 'asc' ? result : -result;
      })
    : [];

  const isLoading = projectLoading || issuesLoading;
  const error = projectError ?? issuesError;

  return (
    <Box sx={{ p: 3, maxWidth: 'var(--content-max-width)', mx: 'auto' }}>
      <Box display="flex" alignItems="center" justifyContent="space-between" mb={3}>
        <Typography variant="h4">Issues — {code}</Typography>
        {canCreateIssue && (
          <Button
            variant="contained"
            onClick={() => navigate(`/projects/${code}/issues/new`)}
          >
            New Issue
          </Button>
        )}
      </Box>

      <IssueFilters />

      {isLoading && (
        <Box display="flex" justifyContent="center" py={6}>
          <CircularProgress />
        </Box>
      )}

      {!isLoading && error && (
        <Alert severity="error">
          {error instanceof Error ? error.message : 'Failed to load issues.'}
        </Alert>
      )}

      {!isLoading && !error && (
        <IssueTable
          issues={sorted}
          code={code!}
          sortField={sortField}
          sortDir={sortDir}
          onSort={handleSort}
        />
      )}
    </Box>
  );
}
