import { useState } from 'react'
import { Box, Button, Typography } from '@mui/material'
import { useReports } from '../hooks/useReports'
import { UsdaReport } from '../types/reports'
import ReportsTable from '../components/ReportsTable'
import AddReportModal from '../components/AddReportModal'
import InactivateModal from '../components/InactivateModal'
import BulkActionBar from '../components/BulkActionBar'

export default function ActiveReportsPage() {
  const { reports, loading, error, refetch, addReport, inactivateReport, triggerReport, runStates } = useReports()
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())
  const [addModalOpen, setAddModalOpen] = useState(false)
  const [reportToInactivate, setReportToInactivate] = useState<UsdaReport | null>(null)

  return (
    <Box sx={{ p: 3 }}>
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
        <Typography variant="h5">Active USDA Reports</Typography>
        <Button variant="contained" onClick={() => setAddModalOpen(true)}>
          Add Report
        </Button>
      </Box>

      <BulkActionBar
        selectedIds={selectedIds}
        reports={reports}
        onDeactivate={r => setReportToInactivate(r)}
        triggerReport={triggerReport}
        onClear={() => setSelectedIds(new Set())}
      />

      <ReportsTable
        reports={reports}
        loading={loading}
        error={error}
        selectedIds={selectedIds}
        onSelectionChange={setSelectedIds}
        onInactivate={setReportToInactivate}
        runStates={runStates}
      />

      <AddReportModal
        open={addModalOpen}
        onClose={() => setAddModalOpen(false)}
        onSuccess={() => {
          setAddModalOpen(false)
          refetch()
        }}
        addReport={addReport}
        triggerReport={triggerReport}
      />

      <InactivateModal
        open={reportToInactivate !== null}
        report={reportToInactivate}
        onClose={() => setReportToInactivate(null)}
        onSuccess={() => {
          setReportToInactivate(null)
          refetch()
        }}
        inactivateReport={inactivateReport}
      />
    </Box>
  )
}
