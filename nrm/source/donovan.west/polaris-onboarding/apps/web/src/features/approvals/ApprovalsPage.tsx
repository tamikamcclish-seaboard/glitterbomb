import { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  CircularProgress,
  Alert,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogContentText,
  DialogActions,
} from '@mui/material';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import CancelIcon from '@mui/icons-material/Cancel';
import { getPendingApprovals, approveRequest, denyRequest } from '../../services/api.service';
import type { OnboardingRequest } from '@polaris-onboarding/shared';

export default function ApprovalsPage() {
  const [requests, setRequests] = useState<OnboardingRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [processing, setProcessing] = useState<number | null>(null);
  const [confirmDialog, setConfirmDialog] = useState<{
    request: OnboardingRequest;
    action: 'approve' | 'deny';
  } | null>(null);

  useEffect(() => {
    async function load() {
      try {
        const data = await getPendingApprovals();
        setRequests(data);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load pending approvals');
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  const handleAction = async () => {
    if (!confirmDialog) return;
    const { request, action } = confirmDialog;
    setConfirmDialog(null);
    setProcessing(request.id);
    setActionError(null);

    try {
      if (action === 'approve') {
        await approveRequest(request.approvalToken!);
      } else {
        await denyRequest(request.approvalToken!);
      }
      setRequests((prev) => prev.filter((r) => r.id !== request.id));
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : `Failed to ${action} request`
      );
    } finally {
      setProcessing(null);
    }
  };

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', mt: 8 }}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box sx={{ maxWidth: 1200, mx: 'auto', mt: 4, mb: 4 }}>
      <Typography variant="h4" gutterBottom>
        Pending Approvals
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
        Requests assigned to you that are waiting for approval or denial.
      </Typography>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}
      {actionError && (
        <Alert severity="error" sx={{ mb: 2 }} onClose={() => setActionError(null)}>
          {actionError}
        </Alert>
      )}

      {requests.length === 0 ? (
        <Alert severity="info">No pending approvals assigned to you.</Alert>
      ) : (
        <TableContainer component={Paper}>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell><strong>Name</strong></TableCell>
                <TableCell><strong>Email</strong></TableCell>
                <TableCell><strong>Phone</strong></TableCell>
                <TableCell><strong>Security Group</strong></TableCell>
                <TableCell><strong>Locations</strong></TableCell>
                <TableCell><strong>Contract Company</strong></TableCell>
                <TableCell><strong>Submitted By</strong></TableCell>
                <TableCell><strong>Submitted At</strong></TableCell>
                <TableCell align="center"><strong>Actions</strong></TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {requests.map((r) => (
                <TableRow key={r.id}>
                  <TableCell>{r.firstName} {r.lastName}</TableCell>
                  <TableCell>{r.email}</TableCell>
                  <TableCell>{r.phone}</TableCell>
                  <TableCell>{r.securityGroupName}</TableCell>
                  <TableCell>
                    {r.locations
                      ? r.locations.split('\n').filter(Boolean).join(', ')
                      : '—'}
                  </TableCell>
                  <TableCell>{r.contractCompanyName || '—'}</TableCell>
                  <TableCell>{r.submittedBy}</TableCell>
                  <TableCell>{new Date(r.submittedAt).toLocaleString()}</TableCell>
                  <TableCell align="center">
                    <Box sx={{ display: 'flex', gap: 1, justifyContent: 'center' }}>
                      <Button
                        size="small"
                        variant="contained"
                        color="success"
                        startIcon={<CheckCircleIcon />}
                        disabled={processing === r.id}
                        onClick={() => setConfirmDialog({ request: r, action: 'approve' })}
                      >
                        Approve
                      </Button>
                      <Button
                        size="small"
                        variant="outlined"
                        color="error"
                        startIcon={<CancelIcon />}
                        disabled={processing === r.id}
                        onClick={() => setConfirmDialog({ request: r, action: 'deny' })}
                      >
                        Deny
                      </Button>
                    </Box>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      <Dialog open={!!confirmDialog} onClose={() => setConfirmDialog(null)}>
        <DialogTitle>
          {confirmDialog?.action === 'approve' ? 'Approve Request' : 'Deny Request'}
        </DialogTitle>
        <DialogContent>
          <DialogContentText>
            Are you sure you want to {confirmDialog?.action} the onboarding request
            for <strong>{confirmDialog?.request.firstName} {confirmDialog?.request.lastName}</strong>
            {' '}({confirmDialog?.request.email})?
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setConfirmDialog(null)}>Cancel</Button>
          <Button
            onClick={handleAction}
            color={confirmDialog?.action === 'approve' ? 'success' : 'error'}
            variant="contained"
          >
            {confirmDialog?.action === 'approve' ? 'Approve' : 'Deny'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
