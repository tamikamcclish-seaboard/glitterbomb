import { useState } from 'react'
import { Box, Typography } from '@mui/material'
import { useInactiveReports } from '../hooks/useInactiveReports'
import { UsdaReport } from '../types/reports'
import InactiveTable from '../components/InactiveTable'
import BulkActionBar from '../components/BulkActionBar'

const noOpTrigger = async (_reportId: string): Promise<{ triggered: boolean; runId: string | null }> => ({
  triggered: false,
  runId: null,
})

export default function InactiveReportsPage() {
  const { reports, loading, error } = useInactiveReports()
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())

  return (
    <Box sx={{ p: 3 }}>
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
        <Typography variant="h5">Inactive USDA Reports</Typography>
      </Box>

      <BulkActionBar
        selectedIds={selectedIds}
        reports={reports as UsdaReport[]}
        triggerReport={noOpTrigger}
        onClear={() => setSelectedIds(new Set())}
      />

      <InactiveTable
        reports={reports}
        loading={loading}
        error={error}
        selectedIds={selectedIds}
        onSelectionChange={setSelectedIds}
      />
    </Box>
  )
}
