import { useState } from 'react';
import { Container, Box, Typography, Button, CircularProgress, Alert } from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import { useNavigate } from 'react-router-dom';
import { useDocuments } from '../hooks/useDocuments';
import { useNotifications } from '../hooks/useNotifications';
import DocumentTable from '../components/DocumentTable';
import FilterDropdown from '../components/FilterDropdown';
import AddDocumentModal from '../components/AddDocumentModal';
import NotificationBanner from '../components/NotificationBanner';
import { Authorized } from '../auth/Authorized';

const STATUSES = ['Received', 'Under Review', 'Feedback Sent', 'Response Received', 'Closed'];
const DOC_TYPES = ['Policy', 'Requirement', 'Prototype', 'Test Plan', 'Test Case'];

export default function DashboardPage() {
  const navigate = useNavigate();
  const [statusFilter, setStatusFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [sortField, setSortField] = useState('date');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [modalOpen, setModalOpen] = useState(false);
  const { agingCount, dismissed, dismiss } = useNotifications();

  const { documents, loading, error, refetch } = useDocuments({
    status: statusFilter,
    type: typeFilter,
    sort: sortField,
    order: sortOrder,
  });

  const handleSortChange = (field: string) => {
    if (field === sortField) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortOrder('desc');
    }
  };

  return (
    <Container maxWidth="lg" sx={{ py: 3 }}>
      {agingCount > 0 && !dismissed && (
        <NotificationBanner
          count={agingCount}
          onView={() => {
            setStatusFilter('Feedback Sent');
            dismiss();
          }}
          onDismiss={dismiss}
        />
      )}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2.5, flexWrap: 'wrap', gap: 1.5 }}>
        <Typography variant="h1">Documents</Typography>
        <Authorized action="create">
          <Button variant="contained" startIcon={<AddIcon />} onClick={() => setModalOpen(true)}>
            Add Document
          </Button>
        </Authorized>
      </Box>

      <Box sx={{ display: 'flex', gap: 2, mb: 2.5, flexWrap: 'wrap' }}>
        <FilterDropdown label="Status" value={statusFilter} options={STATUSES} onChange={setStatusFilter} />
        <FilterDropdown label="Type" value={typeFilter} options={DOC_TYPES} onChange={setTypeFilter} />
      </Box>

      <Box aria-live="polite">
        {loading && <CircularProgress aria-label="Loading documents" sx={{ display: 'block', mx: 'auto', mt: 4 }} />}
        {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
        {!loading && !error && (
          <DocumentTable
            documents={documents}
            onRowClick={(id) => navigate(`/documents/${id}`)}
            sortField={sortField}
            sortOrder={sortOrder}
            onSortChange={handleSortChange}
          />
        )}
      </Box>

      <AddDocumentModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onCreated={refetch}
      />
    </Container>
  );
}
