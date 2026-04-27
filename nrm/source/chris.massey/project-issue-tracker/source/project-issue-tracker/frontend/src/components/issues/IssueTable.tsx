import { useNavigate } from 'react-router-dom';
import {
  Box,
  Chip,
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
import type { IssueSummary } from '../../services/issueService';

export type SortField = keyof Pick<
  IssueSummary,
  | 'issueNumber'
  | 'title'
  | 'status'
  | 'severity'
  | 'priority'
  | 'category'
  | 'assigneeUpn'
  | 'createdDate'
  | 'milestoneName'
>;

export type SortDir = 'asc' | 'desc';

interface IssueTableProps {
  issues: IssueSummary[];
  code: string;
  sortField: SortField;
  sortDir: SortDir;
  onSort: (field: SortField) => void;
}

const STATUS_CHIP_COLOR: Record<string, 'info' | 'warning' | 'success' | 'default'> = {
  Open: 'info',
  InProgress: 'warning',
  Resolved: 'success',
  Closed: 'default',
};

const SEVERITY_CHIP_COLOR: Record<string, 'error' | 'warning' | 'info' | 'default'> = {
  Critical: 'error',
  High: 'warning',
  Medium: 'info',
  Low: 'default',
};

function formatDate(value: string): string {
  return new Date(value).toLocaleDateString();
}

function SortHeader({ field, label, sortField, sortDir, onSort }: {
  field: SortField;
  label: string;
  sortField: SortField;
  sortDir: SortDir;
  onSort: (f: SortField) => void;
}) {
  return (
    <TableSortLabel
      active={sortField === field}
      direction={sortField === field ? sortDir : 'asc'}
      onClick={() => onSort(field)}
    >
      {label}
    </TableSortLabel>
  );
}

export default function IssueTable({ issues, code, sortField, sortDir, onSort }: IssueTableProps) {
  const navigate = useNavigate();

  if (issues.length === 0) {
    return (
      <Box py={6} textAlign="center">
        <Typography color="text.secondary">
          No issues found. Try adjusting filters.
        </Typography>
      </Box>
    );
  }

  return (
    <TableContainer component={Paper} sx={{ overflowX: "auto" }}>
      <Table size="small">
        <TableHead>
          <TableRow>
            <TableCell sx={{ width: 60 }}>
              <SortHeader field="issueNumber" label="#" sortField={sortField} sortDir={sortDir} onSort={onSort} />
            </TableCell>
            <TableCell>
              <SortHeader field="title" label="Title" sortField={sortField} sortDir={sortDir} onSort={onSort} />
            </TableCell>
            <TableCell>
              <SortHeader field="status" label="Status" sortField={sortField} sortDir={sortDir} onSort={onSort} />
            </TableCell>
            <TableCell>
              <SortHeader field="severity" label="Severity" sortField={sortField} sortDir={sortDir} onSort={onSort} />
            </TableCell>
            <TableCell>
              <SortHeader field="priority" label="Priority" sortField={sortField} sortDir={sortDir} onSort={onSort} />
            </TableCell>
            <TableCell>
              <SortHeader field="category" label="Category" sortField={sortField} sortDir={sortDir} onSort={onSort} />
            </TableCell>
            <TableCell>
              <SortHeader field="assigneeUpn" label="Assignee" sortField={sortField} sortDir={sortDir} onSort={onSort} />
            </TableCell>
            <TableCell>
              <SortHeader field="createdDate" label="Created" sortField={sortField} sortDir={sortDir} onSort={onSort} />
            </TableCell>
            <TableCell>
              <SortHeader field="milestoneName" label="Milestone" sortField={sortField} sortDir={sortDir} onSort={onSort} />
            </TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {issues.map(issue => (
            <TableRow
              key={issue.id}
              hover
              sx={{ cursor: 'pointer' }}
              onClick={() =>
                navigate(`/projects/${code}/issues/number/${issue.issueNumber}`)
              }
            >
              <TableCell>{issue.issueNumber}</TableCell>
              <TableCell
                sx={{
                  maxWidth: 300,
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}
              >
                {issue.title}
              </TableCell>
              <TableCell>
                <Chip
                  label={issue.status}
                  color={STATUS_CHIP_COLOR[issue.status] ?? 'default'}
                  size="small"
                />
              </TableCell>
              <TableCell>
                <Chip
                  label={issue.severity}
                  color={SEVERITY_CHIP_COLOR[issue.severity] ?? 'default'}
                  size="small"
                />
              </TableCell>
              <TableCell>{issue.priority}</TableCell>
              <TableCell>{issue.category}</TableCell>
              <TableCell>{issue.assigneeUpn ?? 'Unassigned'}</TableCell>
              <TableCell>{formatDate(issue.createdDate)}</TableCell>
              <TableCell>{issue.milestoneName ?? '—'}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  );
}