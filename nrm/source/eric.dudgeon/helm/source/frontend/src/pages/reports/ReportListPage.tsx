import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box, Typography, Button, Card, CardContent, CardActions, IconButton,
  Chip, Stack, Dialog, DialogTitle, DialogContent, DialogContentText,
  DialogActions, Skeleton, Divider, Tooltip,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import PlayArrowIcon from '@mui/icons-material/PlayArrow';
import LockIcon from '@mui/icons-material/Lock';
import ShareIcon from '@mui/icons-material/Share';
import { getReports, deleteReport, type SavedReport } from '../../api/reports';

export default function ReportListPage() {
  const navigate = useNavigate();
  const [reports, setReports] = useState<SavedReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleteTarget, setDeleteTarget] = useState<SavedReport | null>(null);

  useEffect(() => { document.title = 'Reports — HELM'; }, []);

  const fetchReports = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getReports();
      setReports(data);
    } catch (err) {
      console.error('Failed to fetch reports:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchReports(); }, [fetchReports]);

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteReport(deleteTarget.id);
      setDeleteTarget(null);
      fetchReports();
    } catch (err) {
      console.error('Failed to delete report:', err);
    }
  };

  const systemReports = reports.filter(r => r.isSystem);
  const sharedReports = reports.filter(r => r.isShared && !r.isSystem);
  const myReports = reports.filter(r => !r.isShared && !r.isSystem);

  const formatDate = (iso: string) =>
    new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

  const renderSection = (title: string, items: SavedReport[], icon: React.ReactNode) => {
    if (items.length === 0) return null;
    return (
      <Box sx={{ mb: 4 }}>
        <Stack direction="row" spacing={1} sx={{ mb: 2, alignItems: 'center' }}>
          {icon}
          <Typography variant="h6">{title}</Typography>
          <Chip label={items.length} size="small" />
        </Stack>
        <Stack spacing={2}>
          {items.map(report => (
            <Card key={report.id} variant="outlined">
              <CardContent sx={{ pb: 1 }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <Box>
                    <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
                      {report.name}
                    </Typography>
                    {report.description && (
                      <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                        {report.description}
                      </Typography>
                    )}
                    <Typography variant="caption" color="text.secondary" sx={{ mt: 1, display: 'block' }}>
                      {report.createdBy
                        ? `${report.createdBy.firstName} ${report.createdBy.lastName}`
                        : 'System'}
                      {' · '}
                      {formatDate(report.createdAt)}
                    </Typography>
                  </Box>
                  <Stack direction="row" spacing={0.5}>
                    {report.isSystem && (
                      <Chip icon={<LockIcon />} label="System" size="small" variant="outlined" />
                    )}
                    {report.isShared && !report.isSystem && (
                      <Chip icon={<ShareIcon />} label="Shared" size="small" color="info" variant="outlined" />
                    )}
                  </Stack>
                </Box>
              </CardContent>
              <CardActions sx={{ px: 2, pb: 1.5 }}>
                <Button
                  size="small"
                  startIcon={<PlayArrowIcon />}
                  onClick={() => navigate(`/reports/${report.id}/run`)}
                >
                  Run
                </Button>
                {!report.isSystem && (
                  <>
                    <Tooltip title="Edit">
                      <IconButton
                        size="small"
                        aria-label="Edit report"
                        onClick={() => navigate(`/reports/${report.id}/edit`)}
                      >
                        <EditIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                    <Tooltip title="Delete">
                      <IconButton
                        size="small"
                        color="error"
                        aria-label="Delete report"
                        onClick={() => setDeleteTarget(report)}
                      >
                        <DeleteIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                  </>
                )}
              </CardActions>
            </Card>
          ))}
        </Stack>
      </Box>
    );
  };

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h4" sx={{ fontWeight: 700 }}>Reports</Typography>
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={() => navigate('/reports/new')}
        >
          New Report
        </Button>
      </Box>

      {loading ? (
        <Stack spacing={2}>
          {[1, 2, 3].map(i => (
            <Skeleton key={i} variant="rounded" height={100} />
          ))}
        </Stack>
      ) : reports.length === 0 ? (
        <Box sx={{ textAlign: 'center', py: 8 }}>
          <Typography color="text.secondary" sx={{ mb: 2 }}>
            No reports yet. Create your first custom report.
          </Typography>
          <Button variant="outlined" startIcon={<AddIcon />} onClick={() => navigate('/reports/new')}>
            Create Report
          </Button>
        </Box>
      ) : (
        <>
          {renderSection('System Reports', systemReports, <LockIcon color="action" />)}
          {systemReports.length > 0 && (sharedReports.length > 0 || myReports.length > 0) && <Divider sx={{ mb: 3 }} />}
          {renderSection('Shared Reports', sharedReports, <ShareIcon color="info" />)}
          {renderSection('My Reports', myReports, <EditIcon color="action" />)}
        </>
      )}

      <Dialog open={!!deleteTarget} onClose={() => setDeleteTarget(null)}>
        <DialogTitle>Delete Report</DialogTitle>
        <DialogContent>
          <DialogContentText>
            Are you sure you want to delete &ldquo;{deleteTarget?.name}&rdquo;? This action cannot be undone.
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteTarget(null)}>Cancel</Button>
          <Button onClick={handleDelete} color="error" variant="contained">Delete</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
