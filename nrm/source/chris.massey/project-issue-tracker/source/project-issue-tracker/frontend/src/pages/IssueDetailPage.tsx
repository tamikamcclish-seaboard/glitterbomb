import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Divider,
  Grid,
  Paper,
  Typography,
} from '@mui/material';
import dayjs from 'dayjs';
import { useSession } from '../store/SessionContext';
import { projectService } from '../services/projectService';
import { issueService } from '../services/issueService';
import CommentThread from '../components/issues/CommentThread';
import AttachmentPanel from '../components/issues/AttachmentPanel';
import ResolutionSection from '../components/issues/ResolutionSection';

function DescriptionViewer({ html }: { html?: string }) {
  const editor = useEditor({
    editable: false,
    content: html ?? '',
    extensions: [StarterKit],
  });
  return <EditorContent editor={editor} />;
}

function SidebarRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <Box mb={1.5}>
      <Typography variant="caption" color="text.secondary" display="block">
        {label}
      </Typography>
      {children}
    </Box>
  );
}

const STATUS_COLORS: Record<string, 'default' | 'info' | 'warning' | 'success' | 'error'> = {
  Open: 'info',
  InProgress: 'warning',
  Resolved: 'success',
  Closed: 'default',
};

const SEVERITY_COLORS: Record<string, 'default' | 'error' | 'warning' | 'info'> = {
  Critical: 'error',
  High: 'error',
  Medium: 'warning',
  Low: 'info',
};

export default function IssueDetailPage() {
  const { code, num } = useParams<{ code: string; num: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { activeRole } = useSession();
  const issueNumber = parseInt(num ?? '0', 10);

  const canAct = activeRole === 'Admin' || activeRole === 'Member';

  const [closing, setClosing] = useState(false);
  const [closeError, setCloseError] = useState<string | null>(null);

  const {
    data: project,
    isLoading: projectLoading,
    error: projectError,
  } = useQuery({
    queryKey: ['project', code],
    queryFn: () => projectService.getProjectByCode(code!),
    enabled: !!code,
  });

  const {
    data: issue,
    isLoading: issueLoading,
    error: issueError,
    refetch: refetchIssue,
  } = useQuery({
    queryKey: ['issue', project?.id, issueNumber],
    queryFn: () => issueService.getIssueByNumber(project!.id, issueNumber),
    enabled: !!project?.id && issueNumber > 0,
  });

  const { data: comments = [], isLoading: commentsLoading } = useQuery({
    queryKey: ['comments', issue?.id],
    queryFn: () => issueService.getComments(project!.id, issue!.id),
    enabled: !!project?.id && !!issue?.id,
  });

  const handleCloseIssue = async () => {
    if (!project || !issue) return;
    setClosing(true);
    setCloseError(null);
    try {
      await issueService.patchIssueStatus(project.id, issue.id, 'Closed', issue.rowVersion);
      await refetchIssue();
      await queryClient.invalidateQueries({ queryKey: ['issues', project.id] });
    } catch {
      setCloseError('Failed to close issue. Please try again.');
    } finally {
      setClosing(false);
    }
  };

  const isLoading = projectLoading || issueLoading;
  const error = projectError ?? issueError;

  return (
    <Box sx={{ p: 3, maxWidth: 'var(--content-max-width)', mx: 'auto' }}>
      {/* Breadcrumb */}
      <Box mb={2}>
        <Typography variant="body2" color="text.secondary">
          <Box
            component="span"
            sx={{ cursor: 'pointer', textDecoration: 'underline' }}
            onClick={() => navigate('/projects')}
          >
            Projects
          </Box>
          {' > '}
          <Box
            component="span"
            sx={{ cursor: 'pointer', textDecoration: 'underline' }}
            onClick={() => navigate(`/projects/${code}/issues`)}
          >
            {code}
          </Box>
          {' > '}
          Issue #{num}
        </Typography>
      </Box>

      {isLoading && (
        <Box display="flex" justifyContent="center" py={6}>
          <CircularProgress />
        </Box>
      )}

      {!isLoading && error && (
        <Alert severity="error">
          {error instanceof Error ? error.message : 'Failed to load issue.'}
        </Alert>
      )}

      {!isLoading && !error && issue && (
        <Grid container spacing={3}>
          {/* ── Main column (65%) ── */}
          <Grid size={{ xs: 12, md: 8 }}>
            <Typography variant="h5" gutterBottom>
              {issue.title}
            </Typography>

            {/* Meta row */}
            <Box display="flex" alignItems="center" gap={1} mb={2} flexWrap="wrap">
              <Typography variant="body2" color="text.secondary">
                Opened by <strong>{issue.createdByUpn}</strong> on{' '}
                {dayjs(issue.createdDate).format('MMM D, YYYY')}
              </Typography>
              <Chip label={issue.category} size="small" variant="outlined" />
            </Box>

            <Divider sx={{ mb: 2 }} />

            {/* Description */}
            <Typography variant="subtitle1" fontWeight={600} mb={1}>
              Description
            </Typography>
            {issue.description ? (
              <DescriptionViewer html={issue.description} />
            ) : (
              <Typography variant="body2" color="text.secondary" mb={2}>
                No description provided.
              </Typography>
            )}

            <Divider sx={{ my: 2 }} />

            {/* Comments */}
            {commentsLoading ? (
              <CircularProgress size={20} />
            ) : (
              <CommentThread
                projectId={project!.id}
                issueId={issue.id}
                comments={comments}
                canComment={canAct}
              />
            )}

            <Divider sx={{ my: 2 }} />

            <AttachmentPanel
              projectId={project!.id}
              issueId={issue.id}
              canUpload={canAct}
            />

            {/* Resolution section — only shown when Resolved */}
            {issue.status === 'Resolved' && (
              <>
                <Divider sx={{ my: 2 }} />
                <ResolutionSection
                  projectId={project!.id}
                  issueId={issue.id}
                  resolutionNotes={issue.resolutionNotes}
                  canUpload={canAct}
                />
              </>
            )}
          </Grid>

          {/* ── Sidebar (35%) ── */}
          <Grid size={{ xs: 12, md: 4 }}>
            <Paper elevation={1} sx={{ p: 2, mb: 2 }}>
              <SidebarRow label="Status">
                <Chip
                  label={issue.status}
                  size="small"
                  color={STATUS_COLORS[issue.status] ?? 'default'}
                />
              </SidebarRow>

              <SidebarRow label="Severity">
                <Chip
                  label={issue.severity}
                  size="small"
                  color={SEVERITY_COLORS[issue.severity] ?? 'default'}
                  variant="outlined"
                />
              </SidebarRow>

              <SidebarRow label="Priority">
                <Typography variant="body2">{issue.priority}</Typography>
              </SidebarRow>

              <SidebarRow label="Category">
                <Chip label={issue.category} size="small" variant="outlined" />
              </SidebarRow>

              <SidebarRow label="Assignee">
                <Typography variant="body2">
                  {issue.assigneeUpn ?? 'Unassigned'}
                </Typography>
              </SidebarRow>

              <SidebarRow label="Milestone">
                <Typography variant="body2">{issue.milestoneName ?? '—'}</Typography>
              </SidebarRow>

              <SidebarRow label="Created">
                <Typography variant="body2">
                  {dayjs(issue.createdDate).format('MMM D, YYYY')} by {issue.createdByUpn}
                </Typography>
              </SidebarRow>

              {issue.resolvedDate && (
                <SidebarRow label="Resolved">
                  <Typography variant="body2">
                    {dayjs(issue.resolvedDate).format('MMM D, YYYY')} by{' '}
                    {issue.resolvedByUpn ?? '—'}
                  </Typography>
                </SidebarRow>
              )}
            </Paper>

            {/* Action buttons — Admin/Member only */}
            {canAct && (
              <Box display="flex" flexDirection="column" gap={1}>
                {closeError && (
                  <Alert severity="error" sx={{ mb: 1 }}>
                    {closeError}
                  </Alert>
                )}
                <Button
                  variant="contained"
                  fullWidth
                  onClick={() => navigate(`/projects/${code}/issues/number/${num}/edit`)}
                >
                  Edit Issue
                </Button>
                {issue.status !== 'Closed' && (
                  <Button
                    variant="outlined"
                    color="error"
                    fullWidth
                    onClick={handleCloseIssue}
                    disabled={closing}
                    startIcon={closing ? <CircularProgress size={16} /> : undefined}
                  >
                    Close Issue
                  </Button>
                )}
              </Box>
            )}
          </Grid>
        </Grid>
      )}
    </Box>
  );
}
