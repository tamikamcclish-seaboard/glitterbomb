import { useState, useEffect, useCallback } from 'react';
import { Box, Typography } from '@mui/material';
import RequestCard from './RequestCard';
import { getRequests, markReceived, type PurchaseRequest } from '../services/requestService';
import { useToast } from '../hooks/useToast';

export default function RequestList() {
  const [requests, setRequests] = useState<PurchaseRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const { showToast } = useToast();

  const loadRequests = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getRequests();
      setRequests(data);
    } catch {
      showToast('Failed to load requests', undefined, 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => { loadRequests(); }, [loadRequests]);

  const handleMarkReceived = async (id: number) => {
    try {
      await markReceived(id);
      setRequests(prev =>
        prev.map(r => r.id === id
          ? { ...r, status: 'received', receivedAt: new Date().toISOString() }
          : r
        )
      );
      showToast('Request Updated', 'Request has been marked as received.');
    } catch {
      showToast('Update Failed', 'Could not mark request as received.', 'error');
    }
  };

  if (loading) {
    return (
      <Box>
        <Typography variant="h5" sx={{ fontWeight: 700 }} gutterBottom>Purchase Requests</Typography>
        <Typography color="text.secondary">Loading requestsΓÇª</Typography>
      </Box>
    );
  }

  return (
    <Box>
      <Typography variant="h5" sx={{ fontWeight: 700 }} gutterBottom>
        Purchase Requests
      </Typography>

      {requests.length === 0 ? (
        <Typography color="text.secondary">No purchase requests found.</Typography>
      ) : (
        requests.map(req => (
          <RequestCard key={req.id} request={req} onMarkReceived={handleMarkReceived} />
        ))
      )}
    </Box>
  );
}
