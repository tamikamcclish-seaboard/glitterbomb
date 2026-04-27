import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Divider,
  Paper,
  Snackbar,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import AssessmentIcon from '@mui/icons-material/Assessment';
import { projectService } from '../services/projectService';
import { reportService, type ProjectStatusReport } from '../services/reportService';

const ISSUE_STATUS_COLOR: Record<string, 'info' | 'warning' | 'success' | 'default'> = {
  Open: 'info',
  InProgress: 'warning',
  Resolved: 'success',
  Closed: 'default',
};

const MILESTONE_STATUS_COLOR: Record<string, 'success' | 'warning' | 'error' | 'default'> = {
  OnTrack: 'success',
  AtRisk: 'warning',
  Blocked: 'error',
  Completed: 'default',
};

const PROJECT_STATUS_COLOR: Record<string, 'default' | 'success' | 'warning' | 'primary' | 'error'> = {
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

﻿function buildEmailHtml(report: ProjectStatusReport): string {
  const PRIMARY = '#1565C0';
  const issueStatusBg: Record<string, string> = {
    Open: '#0288d1', InProgress: '#ed6c02', Resolved: '#2e7d32', Closed: '#9e9e9e',
  };
  const milestoneStatusBg: Record<string, string> = {
    OnTrack: '#2e7d32', AtRisk: '#ed6c02', Blocked: '#d32f2f', Completed: '#9e9e9e',
  };
  const projectStatusBg: Record<string, string> = {
    Planning: '#9e9e9e', Active: '#2e7d32', OnHold: '#ed6c02', Completed: '#1976d2', Cancelled: '#d32f2f',
  };
  function badge(label: string, bg: string): string {
    return `<span style="display:inline-block;padding:2px 8px;border-radius:12px;font-size:12px;font-weight:600;background:${bg};color:#fff">${label}</span>`;
  }
  const th = 'padding:8px;text-align:left;font-size:13px;font-weight:600;border-bottom:2px solid #e0e0e0;background:#f5f5f5';
  const td = 'padding:6px 8px;border-bottom:1px solid #e0e0e0;vertical-align:top;font-size:13px';

  const milestoneRows = report.milestones
    .map(m => `<tr><td style="${td}">${m.name}</td><td style="${td}">${badge(m.status, milestoneStatusBg[m.status] ?? '#9e9e9e')}</td><td style="${td}">${formatDate(m.startDate)}</td><td style="${td}">${formatDate(m.targetEndDate)}</td></tr>`)
    .join('\n');

  const issueRows = report.issues
    .map(i => `<tr><td style="${td};font-family:Consolas,monospace;white-space:nowrap">${i.issueRef}</td><td style="${td}">${i.title}</td><td style="${td}">${badge(i.status, issueStatusBg[i.status] ?? '#9e9e9e')}</td><td style="${td}">${i.severity}</td><td style="${td}">${i.priority}</td><td style="${td}">${i.assigneeUpn ?? '—'}</td><td style="${td}">${i.milestoneName ?? '—'}</td><td style="${td}">${i.category}</td><td style="${td}">${formatDate(i.createdDate)}</td></tr>`)
    .join('\n');

  const milestoneBlock = report.milestones.length === 0
    ? '<p style="color:#9e9e9e;margin:0 0 20px">No milestones defined.</p>'
    : `<table style="width:100%;border-collapse:collapse;border:1px solid #e0e0e0;margin-bottom:24px"><thead><tr><th style="${th}">Name</th><th style="${th}">Status</th><th style="${th}">Start Date</th><th style="${th}">Target Date</th></tr></thead><tbody>${milestoneRows}</tbody></table>`;

  const issueBlock = report.issues.length === 0
    ? '<p style="color:#9e9e9e;margin:0">No issues found.</p>'
    : `<table style="width:100%;border-collapse:collapse;border:1px solid #e0e0e0"><thead><tr><th style="${th}">Ref</th><th style="${th}">Title</th><th style="${th}">Status</th><th style="${th}">Severity</th><th style="${th}">Priority</th><th style="${th}">Assignee</th><th style="${th}">Milestone</th><th style="${th}">Category</th><th style="${th}">Created</th></tr></thead><tbody>${issueRows}</tbody></table>`;

  return `
<div style="font-family:Calibri,Arial,sans-serif;font-size:14px;color:#212121;max-width:960px">
  <div style="background:${PRIMARY};color:#fff;padding:20px 24px">
    <div style="font-size:20px;font-weight:700;margin-bottom:8px">
      ${report.projectName}&nbsp;${badge(report.projectCode, 'rgba(255,255,255,0.25)')}&nbsp;${badge(report.status, projectStatusBg[report.status] ?? '#9e9e9e')}
    </div>
    <table style="border-collapse:collapse"><tr>
      <td style="padding-right:28px;vertical-align:top"><div style="font-size:11px;opacity:0.75">Project Manager</div><div style="font-size:13px">${report.projectManagerUpn ?? '—'}</div></td>
      <td style="padding-right:28px;vertical-align:top"><div style="font-size:11px;opacity:0.75">Team(s)</div><div style="font-size:13px">${report.teamNames.length > 0 ? report.teamNames.join(', ') : '—'}</div></td>
      <td style="padding-right:28px;vertical-align:top"><div style="font-size:11px;opacity:0.75">Start Date</div><div style="font-size:13px">${formatDate(report.startDate)}</div></td>
      <td style="vertical-align:top"><div style="font-size:11px;opacity:0.75">Target End</div><div style="font-size:13px">${formatDate(report.targetEndDate)}</div></td>
    </tr></table>
  </div>
  <div style="padding:20px 24px;border:1px solid #e0e0e0;border-top:none">
    <h3 style="margin:0 0 12px;font-size:16px;font-weight:600">Milestones (${report.milestones.length})</h3>
    ${milestoneBlock}
    <hr style="border:none;border-top:1px solid #e0e0e0;margin:4px 0 20px">
    <h3 style="margin:0 0 12px;font-size:16px;font-weight:600">Issues (${report.issues.length})</h3>
    ${issueBlock}
  </div>
  <p style="font-size:11px;color:#9e9e9e;margin:6px 0 0">Generated ${new Date().toLocaleString()}</p>
</div>`.trim();
}


interface ReportOutputProps {
  report: ProjectStatusReport;
}

function ReportOutput({ report }: ReportOutputProps) {
  return (
    <Box id="report-output" sx={{ fontFamily: 'inherit' }}>
      {/* Header */}
      <Box
        sx={{
          background: 'var(--color-primary)',
          color: '#fff',
          p: 3,
          borderRadius: '4px 4px 0 0',
        }}
      >
        <Box display="flex" alignItems="center" gap={2} flexWrap="wrap">
          <Typography variant="h5" component="h2" fontWeight={700}>
            {report.projectName}
          </Typography>
          <Chip
            label={report.projectCode}
            size="small"
            sx={{ bgcolor: 'rgba(255,255,255,0.2)', color: '#fff', fontWeight: 600 }}
          />
          <Chip
            label={report.status}
            color={PROJECT_STATUS_COLOR[report.status] ?? 'default'}
            size="small"
          />
        </Box>

        <Box mt={1.5} display="flex" gap={4} flexWrap="wrap">
          <Box>
            <Typography variant="caption" sx={{ opacity: 0.75 }}>
              Project Manager
            </Typography>
            <Typography variant="body2">{report.projectManagerUpn ?? '—'}</Typography>
          </Box>
          <Box>
            <Typography variant="caption" sx={{ opacity: 0.75 }}>
              Team(s)
            </Typography>
            <Typography variant="body2">
              {report.teamNames.length > 0 ? report.teamNames.join(', ') : '—'}
            </Typography>
          </Box>
          <Box>
            <Typography variant="caption" sx={{ opacity: 0.75 }}>
              Start Date
            </Typography>
            <Typography variant="body2">{formatDate(report.startDate)}</Typography>
          </Box>
          <Box>
            <Typography variant="caption" sx={{ opacity: 0.75 }}>
              Target End
            </Typography>
            <Typography variant="body2">{formatDate(report.targetEndDate)}</Typography>
          </Box>
        </Box>
      </Box>

      {/* Milestones */}
      <Box sx={{ p: 3, pt: 2 }}>
        <Typography variant="h6" gutterBottom>
          Milestones ({report.milestones.length})
        </Typography>
        {report.milestones.length === 0 ? (
          <Typography variant="body2" color="text.secondary">
            No milestones defined.
          </Typography>
        ) : (
          <TableContainer component={Paper} variant="outlined">
            <Table size="small">
              <TableHead>
                <TableRow sx={{ bgcolor: 'grey.50' }}>
                  <TableCell>Name</TableCell>
                  <TableCell>Status</TableCell>
                  <TableCell>Start Date</TableCell>
                  <TableCell>Target Date</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {report.milestones.map((m, idx) => (
                  <TableRow key={idx} hover>
                    <TableCell>{m.name}</TableCell>
                    <TableCell>
                      <Chip
                        label={m.status}
                        color={MILESTONE_STATUS_COLOR[m.status] ?? 'default'}
                        size="small"
                      />
                    </TableCell>
                    <TableCell>{formatDate(m.startDate)}</TableCell>
                    <TableCell>{formatDate(m.targetEndDate)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        )}

        <Divider sx={{ my: 3 }} />

        {/* Issues */}
        <Typography variant="h6" gutterBottom>
          Issues ({report.issues.length})
        </Typography>
        {report.issues.length === 0 ? (
          <Typography variant="body2" color="text.secondary">
            No issues found.
          </Typography>
        ) : (
          <TableContainer component={Paper} variant="outlined">
            <Table size="small">
              <TableHead>
                <TableRow sx={{ bgcolor: 'grey.50' }}>
                  <TableCell>Ref</TableCell>
                  <TableCell>Title</TableCell>
                  <TableCell>Status</TableCell>
                  <TableCell>Severity</TableCell>
                  <TableCell>Priority</TableCell>
                  <TableCell>Assignee</TableCell>
                  <TableCell>Milestone</TableCell>
                  <TableCell>Category</TableCell>
                  <TableCell>Created</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {report.issues.map((issue, idx) => (
                  <TableRow key={idx} hover>
                    <TableCell sx={{ fontFamily: 'monospace', whiteSpace: 'nowrap' }}>
                      {issue.issueRef}
                    </TableCell>
                    <TableCell>{issue.title}</TableCell>
                    <TableCell>
                      <Chip
                        label={issue.status}
                        color={ISSUE_STATUS_COLOR[issue.status] ?? 'default'}
                        size="small"
                      />
                    </TableCell>
                    <TableCell>{issue.severity}</TableCell>
                    <TableCell>{issue.priority}</TableCell>
                    <TableCell>{issue.assigneeUpn ?? '—'}</TableCell>
                    <TableCell>{issue.milestoneName ?? '—'}</TableCell>
                    <TableCell>{issue.category}</TableCell>
                    <TableCell>{formatDate(issue.createdDate)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </Box>
    </Box>
  );
}

export default function ReportsPage() {
  const { code } = useParams<{ code: string }>();
  const [report, setReport] = useState<ProjectStatusReport | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [generateError, setGenerateError] = useState<string | null>(null);
  const [snackbarOpen, setSnackbarOpen] = useState(false);

  const { data: project, isLoading: projectLoading, error: projectError } = useQuery({
    queryKey: ['project', code],
    queryFn: () => projectService.getProjectByCode(code!),
    enabled: !!code,
  });

  const handleGenerate = async () => {
    if (!project) return;
    setIsGenerating(true);
    setGenerateError(null);
    try {
      const r = await reportService.getStatusReport(project.id);
      setReport(r);
    } catch (e) {
      setGenerateError(e instanceof Error ? e.message : 'Failed to generate report.');
    } finally {
      setIsGenerating(false);
    }
  };

  const copyHtml = async () => {
    if (!report) return;
    const html = buildEmailHtml(report);
    const text = report.projectName + ' (' + report.projectCode + ') — Status Report\nGenerated ' + new Date().toLocaleString();
    try {
      await navigator.clipboard.write([
        new ClipboardItem({
          'text/html': new Blob([html], { type: 'text/html' }),
          'text/plain': new Blob([text], { type: 'text/plain' }),
        }),
      ]);
    } catch {
      const el = document.createElement('div');
      el.innerHTML = html;
      el.style.cssText = 'position:fixed;top:0;opacity:0;pointer-events:none';
      document.body.appendChild(el);
      const range = document.createRange();
      range.selectNode(el);
      window.getSelection()?.removeAllRanges();
      window.getSelection()?.addRange(range);
      document.execCommand('copy');
      window.getSelection()?.removeAllRanges();
      document.body.removeChild(el);
    }
    setSnackbarOpen(true);
  };

  return (
    <Box sx={{ p: 3, maxWidth: 'var(--content-max-width)', mx: 'auto' }}>
      <Box display="flex" alignItems="center" justifyContent="space-between" mb={3}>
        <Typography variant="h4">
          Status Report{project ? ` — ${project.name}` : ''}
        </Typography>
      </Box>

      {projectLoading && (
        <Box display="flex" justifyContent="center" py={6}>
          <CircularProgress />
        </Box>
      )}

      {projectError && (
        <Alert severity="error">
          {projectError instanceof Error ? projectError.message : 'Failed to load project.'}
        </Alert>
      )}

      {project && (
        <Box mb={3} display="flex" gap={2} alignItems="center">
          <Button
            variant="contained"
            startIcon={<AssessmentIcon />}
            onClick={handleGenerate}
            disabled={isGenerating}
          >
            {isGenerating ? 'Generating…' : 'Generate Report'}
          </Button>
          {isGenerating && <CircularProgress size={24} />}
          {report && (
            <Button
              variant="outlined"
              startIcon={<ContentCopyIcon />}
              onClick={copyHtml}
            >
              Copy for Email
            </Button>
          )}
        </Box>
      )}

      {generateError && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {generateError}
        </Alert>
      )}

      {report && (
        <Paper variant="outlined">
          <ReportOutput report={report} />
        </Paper>
      )}

      <Snackbar
        open={snackbarOpen}
        autoHideDuration={3000}
        onClose={() => setSnackbarOpen(false)}
        message="Report copied to clipboard"
      />
    </Box>
  );
}
