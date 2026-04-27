import Box from '@mui/material/Box';
import Container from '@mui/material/Container';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Skeleton from '@mui/material/Skeleton';
import AppHeader from '../components/AppHeader';
import AppFooter from '../components/AppFooter';
import SummaryCard from '../components/SummaryCard';
import SectionHeader from '../components/SectionHeader';
import DataTable from '../components/DataTable';
import StatusBadge from '../components/StatusBadge';
import DescriptionCell from '../components/DescriptionCell';
import { useDashboardData } from '../hooks/useDashboardData';
import { useRefresh } from '../hooks/useRefresh';
import { useRefreshStatus } from '../hooks/useRefreshStatus';
import { useCurrentUser } from '../auth/UserProvider';
import type { ColumnDef } from '../components/DataTable';
import type { Incident, Problem } from '../types/dashboard';

function formatDate(iso: string): string {
  const date = new Date(iso);
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

const incidentColumns: ColumnDef<Incident>[] = [
  { accessor: 'ticketId', header: 'Ticket #' },
  { accessor: 'title', header: 'Title' },
  { accessor: 'description', header: 'Description', render: (val) => <DescriptionCell description={val as string} /> },
  { accessor: 'status', header: 'Status', render: (val) => <StatusBadge status={val as string} /> },
  { accessor: 'owner', header: 'Owner' },
  { accessor: 'createdDate', header: 'Created', render: (val) => formatDate(val as string) },
  { accessor: 'lastUpdated', header: 'Updated', render: (val) => formatDate(val as string) },
];

const problemColumns: ColumnDef<Problem>[] = [
  { accessor: 'ticketId', header: 'Ticket #' },
  { accessor: 'title', header: 'Title' },
  { accessor: 'description', header: 'Description', render: (val) => <DescriptionCell description={val as string} /> },
  { accessor: 'status', header: 'Status', render: (val) => <StatusBadge status={val as string} /> },
  { accessor: 'owner', header: 'Owner' },
  { accessor: 'createdDate', header: 'Created', render: (val) => formatDate(val as string) },
  { accessor: 'lastUpdated', header: 'Updated', render: (val) => formatDate(val as string) },
];

function LoadingSkeleton() {
  return (
    <Box>
      <Box sx={{ display: 'flex', gap: 2, mb: 3, flexWrap: 'wrap' }}>
        <Skeleton variant="rectangular" width={200} height={120} sx={{ borderRadius: 1 }} />
        <Skeleton variant="rectangular" width={200} height={120} sx={{ borderRadius: 1 }} />
      </Box>
      <Skeleton variant="rectangular" height={32} sx={{ mb: 2, borderRadius: 1 }} />
      <Skeleton variant="rectangular" height={200} sx={{ mb: 3, borderRadius: 1 }} />
      <Skeleton variant="rectangular" height={32} sx={{ mb: 2, borderRadius: 1 }} />
      <Skeleton variant="rectangular" height={200} sx={{ borderRadius: 1 }} />
    </Box>
  );
}

export default function DashboardPage() {
  const { incidents, problems, loading, error, refetch } = useDashboardData();
  const { isRefreshing, triggerRefresh } = useRefresh();
  const { lastRefresh, refetchStatus } = useRefreshStatus();
  const { user } = useCurrentUser();

  const handleRefresh = async () => {
    await triggerRefresh(() => {
      refetch();
      refetchStatus();
    });
  };

  return (
    <Box component="main">
      <AppHeader
        lastRefresh={lastRefresh}
        onRefresh={handleRefresh}
        isRefreshing={isRefreshing}
        userName={user?.name ?? 'User'}
      />

      <Container maxWidth="lg" sx={{ py: 3 }}>
        {loading && <LoadingSkeleton />}

        {error && (
          <Alert
            severity="error"
            sx={{ mb: 3 }}
            action={
              <Button color="inherit" size="small" onClick={refetch}>
                Retry
              </Button>
            }
          >
            {error}
          </Alert>
        )}

        {!loading && (
          <>
            <Box sx={{ display: 'flex', gap: 2, mb: 3, flexWrap: 'wrap' }}>
              <SummaryCard icon="⚠" count={incidents.length} label="Active Sev 1 Incidents" />
              <SummaryCard icon="🔧" count={problems.length} label="Open Problem Tickets" />
            </Box>

            <SectionHeader title="Severity 1 Incidents" />
            <DataTable
              data={incidents}
              columns={incidentColumns}
              defaultSortColumn="lastUpdated"
              defaultSortDirection="desc"
              emptyMessage="No active Severity 1 incidents"
            />

            <SectionHeader title="Problem Management Tickets" />
            <DataTable
              data={problems}
              columns={problemColumns}
              defaultSortColumn="lastUpdated"
              defaultSortDirection="desc"
              emptyMessage="No open problem tickets"
            />
          </>
        )}
      </Container>

      <AppFooter lastRefresh={lastRefresh} />
    </Box>
  );
}
