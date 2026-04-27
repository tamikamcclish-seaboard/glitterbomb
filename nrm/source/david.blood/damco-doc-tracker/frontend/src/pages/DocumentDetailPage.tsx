import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Container,
  Typography,
  Box,
  Paper,
  Grid,
  Button,
  CircularProgress,
  Alert,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogContentText,
  DialogActions,
} from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import { format } from 'date-fns';
import { useDocument } from '../hooks/useDocument';
import { updateStatus } from '../services/documentService';
import { addComment } from '../services/commentService';
import { Authorized } from '../auth/Authorized';
import StatusPill from '../components/StatusPill';
import MilestoneTimeline from '../components/MilestoneTimeline';
import HistoryFeedItem from '../components/HistoryFeedItem';
import CommentItem from '../components/CommentItem';
import CommentInput from '../components/CommentInput';

export default function DocumentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { document: doc, loading, error, refetch } = useDocument(Number(id));
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [posting, setPosting] = useState(false);

  const handleUpdateStatus = async () => {
    setConfirmOpen(false);
    setUpdating(true);
    try {
      await updateStatus(Number(id));
      await refetch();
    } catch {
      // error handled by refetch
    } finally {
      setUpdating(false);
    }
  };

  const handleAddComment = async (body: string) => {
    setPosting(true);
    try {
      await addComment(Number(id), body);
      await refetch();
    } catch {
      // error handled by refetch
    } finally {
      setPosting(false);
    }
  };

  if (loading) {
    return (
      <Container maxWidth="lg" sx={{ py: 3, textAlign: 'center' }}>
        <CircularProgress aria-label="Loading document details" />
      </Container>
    );
  }

  if (error || !doc) {
    return (
      <Container maxWidth="lg" sx={{ py: 3 }}>
        <Alert severity="error">{error ?? 'Document not found.'}</Alert>
        <Button startIcon={<ArrowBackIcon />} onClick={() => navigate('/')} sx={{ mt: 2 }}>
          Back to Dashboard
        </Button>
      </Container>
    );
  }

  const sortedHistory = [...doc.statusHistory].sort(
    (a, b) => new Date(b.changedAt).getTime() - new Date(a.changedAt).getTime()
  );
  const sortedComments = [...doc.comments].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
  const isClosed = doc.currentStatus === 'Closed';

  return (
    <Container maxWidth="lg" sx={{ py: 3 }}>
      <Button startIcon={<ArrowBackIcon />} onClick={() => navigate('/')} sx={{ mb: 2 }}>
        Back to Dashboard
      </Button>

      {/* Header + metadata */}
      <Paper sx={{ p: 3, mb: 3 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 3, flexWrap: 'wrap', gap: 1.5 }}>
          <Typography variant="h5" component="h1">
            {doc.name}
          </Typography>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
            <StatusPill status={doc.currentStatus} />
            <Authorized action="update-status">
              {!isClosed && (
                <Button
                  variant="contained"
                  size="small"
                  onClick={() => setConfirmOpen(true)}
                  disabled={updating}
                >
                  {updating ? 'Updating…' : 'Update Status'}
                </Button>
              )}
            </Authorized>
          </Box>
        </Box>

        <Grid container spacing={2}>
          <Grid size={{ xs: 12, sm: 6 }}>
            <Typography variant="body2" color="text.secondary">Type</Typography>
            <Typography variant="body1">{doc.documentType}</Typography>
          </Grid>
          <Grid size={{ xs: 12, sm: 6 }}>
            <Typography variant="body2" color="text.secondary">Date Received</Typography>
            <Typography variant="body1">{format(new Date(doc.dateReceived), 'MMM d, yyyy')}</Typography>
          </Grid>
          <Grid size={{ xs: 12, sm: 6 }}>
            <Typography variant="body2" color="text.secondary">Created By</Typography>
            <Typography variant="body1">{doc.createdBy}</Typography>
          </Grid>
          <Grid size={{ xs: 12, sm: 6 }}>
            <Typography variant="body2" color="text.secondary">Last Updated</Typography>
            <Typography variant="body1">{format(new Date(doc.updatedAt), 'MMM d, yyyy h:mm a')}</Typography>
          </Grid>
          {doc.notes && (
            <Grid size={{ xs: 12 }}>
              <Typography variant="body2" color="text.secondary">Notes</Typography>
              <Typography variant="body1">{doc.notes}</Typography>
            </Grid>
          )}
        </Grid>
      </Paper>

      {/* Milestone Timeline */}
      <Paper sx={{ p: 3, mb: 3 }}>
        <Typography variant="h6" sx={{ mb: 2 }}>Status Timeline</Typography>
        <MilestoneTimeline currentStatus={doc.currentStatus} statusHistory={doc.statusHistory} />
      </Paper>

      {/* History + Comments side by side on desktop, stacked on mobile */}
      <Grid container spacing={3}>
        <Grid size={{ xs: 12, md: 6 }}>
          <Paper sx={{ p: 3, height: '100%' }}>
            <Typography variant="h6" sx={{ mb: 1.5 }}>Status History</Typography>
            {sortedHistory.length === 0 ? (
              <Typography variant="body2" color="text.secondary">No history yet.</Typography>
            ) : (
              sortedHistory.map((entry) => (
                <HistoryFeedItem key={entry.id} entry={entry} />
              ))
            )}
          </Paper>
        </Grid>

        <Grid size={{ xs: 12, md: 6 }}>
          <Paper sx={{ p: 3, height: '100%' }}>
            <Typography variant="h6" sx={{ mb: 1.5 }}>Comments</Typography>
            <CommentInput onSubmit={handleAddComment} disabled={posting} />
            <Box sx={{ mt: 2 }}>
              {sortedComments.length === 0 ? (
                <Typography variant="body2" color="text.secondary">No comments yet.</Typography>
              ) : (
                sortedComments.map((comment) => (
                  <CommentItem key={comment.id} comment={comment} />
                ))
              )}
            </Box>
          </Paper>
        </Grid>
      </Grid>

      {/* Confirm status update dialog */}
      <Dialog
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        aria-labelledby="confirm-status-title"
        aria-describedby="confirm-status-description"
      >
        <DialogTitle id="confirm-status-title">Update Status</DialogTitle>
        <DialogContent>
          <DialogContentText id="confirm-status-description">
            Advance this document to the next status? This action cannot be undone.
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setConfirmOpen(false)}>Cancel</Button>
          <Button variant="contained" onClick={handleUpdateStatus}>Confirm</Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
}
