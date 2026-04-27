import { useState, useEffect } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import {
  Box,
  Container,
  Paper,
  Typography,
  Button,
  CircularProgress,
  Alert,
  Chip,
} from '@mui/material';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import { getApprovalRequest, submitApproval } from '../../services/api.service';
import type { OnboardingRequest } from '@polaris-onboarding/shared';

export function ApprovalPage() {
  const { token } = useParams<{ token: string }>();
  const [searchParams] = useSearchParams();
  const approverEmail = searchParams.get('approver')
    ? decodeURIComponent(searchParams.get('approver')!)
    : null;

  const [request, setRequest] = useState<OnboardingRequest | null>(null);
  const [loading, setLoading] = useState(true);
  const [approving, setApproving] = useState(false);
  const [approved, setApproved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [approveError, setApproveError] = useState<string | null>(null);
  const [approveInfoMsg, setApproveInfoMsg] = useState<string | null>(null);

  useEffect(() => {
    async function load() {
      if (!token) {
        setError('Invalid approval link.');
        setLoading(false);
        return;
      }
      try {
        const data = await getApprovalRequest(token);
        setRequest(data);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load approval request');
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [token]);

  async function handleApprove() {
    if (!token || !approverEmail) return;
    setApproving(true);
    setApproveError(null);
    setApproveInfoMsg(null);
    try {
      await submitApproval(token, approverEmail);
      setApproved(true);
    } catch (err) {
      const e = err as Error & { status?: number };
      if (e.status === 409) {
        setApproveInfoMsg('This request has already been approved by another approver.');
      } else if (e.status === 403) {
        setApproveError('You are not an authorized approver for this security group.');
      } else {
        setApproveError(e.message || 'An unexpected error occurred.');
      }
    } finally {
      setApproving(false);
    }
  }

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '100vh' }}>
        <CircularProgress />
      </Box>
    );
  }

  if (error) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '100vh' }}>
        <Container maxWidth="sm">
          <Paper sx={{ p: 4, mt: 4 }}>
            <Alert severity="error">{error}</Alert>
          </Paper>
        </Container>
      </Box>
    );
  }

  if (!approverEmail) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '100vh' }}>
        <Container maxWidth="sm">
          <Paper sx={{ p: 4, mt: 4 }}>
            <Alert severity="warning">
              Invalid approval link. The link you followed is missing required information. Please check your email and try again.
            </Alert>
          </Paper>
        </Container>
      </Box>
    );
  }

  if (!request) {
    return null;
  }

  // Already approved from initial fetch
  if (request.status === 'approved') {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '100vh' }}>
        <Container maxWidth="sm">
          <Paper sx={{ p: 4, mt: 4 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
              <CheckCircleOutlineIcon color="success" />
              <Typography variant="h6" color="success.main">
                This request has already been approved.
              </Typography>
            </Box>
            <Typography variant="body2" color="text.secondary">
              Approved by: {request.approvedBy}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Approved at:{' '}
              {request.approvedAt
                ? new Date(request.approvedAt).toLocaleString()
                : '—'}
            </Typography>
          </Paper>
        </Container>
      </Box>
    );
  }

  // Success state after approving
  if (approved) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '100vh' }}>
        <Container maxWidth="sm">
          <Paper sx={{ p: 4, mt: 4 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
              <CheckCircleOutlineIcon color="success" fontSize="large" />
              <Typography variant="h5" color="success.main">
                Request Approved
              </Typography>
            </Box>
            <Typography variant="body1">
              The request for {request.firstName} {request.lastName} has been approved. The IT Service Desk has been notified.
            </Typography>
          </Paper>
        </Container>
      </Box>
    );
  }

  // Pending — show details + approve button
  return (
    <Box sx={{ display: 'flex', justifyContent: 'center', minHeight: '100vh', pt: 4 }}>
      <Container maxWidth="sm">
        <Paper sx={{ p: 4, mt: 4 }}>
          <Typography variant="h5" gutterBottom>
            Polaris Onboarding Approval Request
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
            Please review the request details below and approve if appropriate.
          </Typography>

          <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 2, mb: 3 }}>
            <Box>
              <Typography variant="caption" color="text.secondary">First Name</Typography>
              <Typography variant="body1">{request.firstName}</Typography>
            </Box>
            <Box>
              <Typography variant="caption" color="text.secondary">Last Name</Typography>
              <Typography variant="body1">{request.lastName}</Typography>
            </Box>
            <Box>
              <Typography variant="caption" color="text.secondary">Email</Typography>
              <Typography variant="body1">{request.email}</Typography>
            </Box>
            <Box>
              <Typography variant="caption" color="text.secondary">Phone</Typography>
              <Typography variant="body1">{request.phone}</Typography>
            </Box>
            <Box>
              <Typography variant="caption" color="text.secondary">Security Group</Typography>
              <Typography variant="body1">{request.securityGroupName}</Typography>
            </Box>
            {request.locations && (
              <Box>
                <Typography variant="caption" color="text.secondary">Locations</Typography>
                <Typography variant="body1">
                  {request.locations.split('\n').filter(Boolean).join(', ')}
                </Typography>
              </Box>
            )}
            {request.contractCompanyName && (
              <Box>
                <Typography variant="caption" color="text.secondary">Contract Company</Typography>
                <Typography variant="body1">{request.contractCompanyName}</Typography>
              </Box>
            )}
            <Box>
              <Typography variant="caption" color="text.secondary">Submitted By</Typography>
              <Typography variant="body1">{request.submittedBy}</Typography>
            </Box>
            <Box>
              <Typography variant="caption" color="text.secondary">Submitted At</Typography>
              <Typography variant="body1">
                {new Date(request.submittedAt).toLocaleString()}
              </Typography>
            </Box>
          </Box>

          {approveInfoMsg && (
            <Alert severity="info" sx={{ mb: 2 }}>
              {approveInfoMsg}
            </Alert>
          )}
          {approveError && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {approveError}
            </Alert>
          )}

          {!approveInfoMsg && (
            <Button
              variant="contained"
              color="primary"
              size="large"
              disabled={approving}
              onClick={handleApprove}
              startIcon={approving ? <CircularProgress size={18} color="inherit" /> : undefined}
            >
              {approving ? 'Approving…' : 'Approve Request'}
            </Button>
          )}

          <Box sx={{ mt: 2 }}>
            <Typography variant="caption" color="text.secondary">
              Approving as: {approverEmail}
            </Typography>
          </Box>

          <Box sx={{ mt: 1 }}>
            <Chip label="Pending Approval" color="warning" size="small" />
          </Box>
        </Paper>
      </Container>
    </Box>
  );
}
