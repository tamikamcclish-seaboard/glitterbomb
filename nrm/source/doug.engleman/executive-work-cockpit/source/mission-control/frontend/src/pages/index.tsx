import { useState } from 'react'
import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import Alert from '@mui/material/Alert'
import Tooltip from '@mui/material/Tooltip'
import TableCell from '@mui/material/TableCell'
import { useWorkItems } from '../hooks/useWorkItems'
import { KpiStrip } from '../shared/KpiStrip'
import { WorkItemTable } from '../shared/WorkItemTable'
import { WorkItemDetailPanel } from '../shared/WorkItemDetailPanel'
import type { WorkItemListDto } from '../types/WorkItem'

// ── DashboardPage ──────────────────────────────────────────────────────────────

export function DashboardPage() {
  const { data: items = [], isLoading } = useWorkItems()
  const open = items.filter((i) => i.status !== 'Completed' && i.status !== 'Cancelled')
  const [selected, setSelected] = useState<WorkItemListDto | null>(null)
  const [blockedFilter, setBlockedFilter] = useState(false)

  const filtered = blockedFilter ? open.filter((i) => i.riskFlags.includes('Blocked')) : open

  return (
    <Box>
      <Typography variant="h5" fontWeight={700} gutterBottom>
        Dashboard
      </Typography>
      <KpiStrip items={open} onBlockedClick={() => setBlockedFilter((v) => !v)} />
      {blockedFilter && (
        <Box sx={{ mb: 1 }}>
          <Typography
            variant="caption"
            color="error"
            sx={{ cursor: 'pointer', textDecoration: 'underline' }}
            onClick={() => setBlockedFilter(false)}
          >
            Showing blocked items only — click to clear
          </Typography>
        </Box>
      )}
      <WorkItemTable
        items={filtered}
        loading={isLoading}
        onRowClick={setSelected}
        showDueDate
      />
      {selected && (
        <WorkItemDetailPanel
          workItemId={selected.id}
          onClose={() => setSelected(null)}
        />
      )}
    </Box>
  )
}

// ── WorkItemsPage ─────────────────────────────────────────────────────────────

export function WorkItemsPage() {
  const { data: items = [], isLoading, isError } = useWorkItems()
  const open = items.filter((i) => i.status !== 'Completed' && i.status !== 'Cancelled')
  const [selected, setSelected] = useState<WorkItemListDto | null>(null)

  return (
    <Box>
      <Typography variant="h5" fontWeight={700} gutterBottom>
        All Work Items
      </Typography>
      {isError && (
        <Alert severity="error" sx={{ mb: 2 }}>
          Could not load work items — the API may be unavailable. Try refreshing the page.
        </Alert>
      )}
      <WorkItemTable
        items={open}
        loading={isLoading}
        onRowClick={setSelected}
        showDueDate
      />
      {selected && (
        <WorkItemDetailPanel
          workItemId={selected.id}
          onClose={() => setSelected(null)}
        />
      )}
    </Box>
  )
}

// ── DelegationDecayPage ────────────────────────────────────────────────────────

export function DelegationDecayPage() {
  const { data: items = [], isLoading } = useWorkItems()
  const [selected, setSelected] = useState<WorkItemListDto | null>(null)

  const decayItems = items.filter(
    (i) => i.status === 'Delegated' && i.riskFlags.includes('DecayDelegation'),
  )

  return (
    <Box>
      {/* Orange hero banner */}
      <Box
        sx={{
          bgcolor: '#fff3e0',
          border: '1px solid #ffcc80',
          borderRadius: 2,
          px: 3,
          py: 2,
          mb: 3,
          display: 'flex',
          alignItems: 'center',
          gap: 2,
        }}
      >
        <Typography fontSize="2rem">⚠</Typography>
        <Box>
          <Typography variant="h6" fontWeight={700} color="#e65100">
            Delegation Decay
          </Typography>
          <Typography variant="body2" color="text.secondary">
            {decayItems.length} delegated item{decayItems.length !== 1 ? 's' : ''} have exceeded
            their expected update cadence.
          </Typography>
        </Box>
      </Box>

      <WorkItemTable
        items={decayItems}
        loading={isLoading}
        fixedStatus="Delegated"
        onRowClick={setSelected}
        showDueDate
        extraColumns={
          <>
            <TableCell>Cadence</TableCell>
            <TableCell>Overdue By</TableCell>
          </>
        }
        extraCells={(item) => (
          <>
            <TableCell>
              {item.expectedUpdateCadenceDays != null ? `${item.expectedUpdateCadenceDays}d` : '—'}
            </TableCell>
            <TableCell>
              {item.daysSinceLastUpdate != null && item.expectedUpdateCadenceDays != null ? (
                <Typography
                  variant="body2"
                  color="error"
                  fontWeight={700}
                >
                  +{Math.max(0, item.daysSinceLastUpdate - item.expectedUpdateCadenceDays)}d
                </Typography>
              ) : '—'}
            </TableCell>
          </>
        )}
      />

      {selected && (
        <WorkItemDetailPanel
          workItemId={selected.id}
          onClose={() => setSelected(null)}
        />
      )}
    </Box>
  )
}

// ── OnHoldReviewPage ──────────────────────────────────────────────────────────

export function OnHoldReviewPage() {
  const { data: items = [], isLoading } = useWorkItems()
  const [selected, setSelected] = useState<WorkItemListDto | null>(null)

  const onHoldItems = items.filter((i) => i.status === 'On Hold')

  return (
    <Box>
      <Typography variant="h5" fontWeight={700} gutterBottom>
        On Hold Review
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
        Items on hold longer than the 14-day threshold are flagged overdue.
      </Typography>

      <WorkItemTable
        items={onHoldItems}
        loading={isLoading}
        fixedStatus="On Hold"
        onRowClick={setSelected}
        extraColumns={
          <>
            <TableCell>Days On Hold</TableCell>
          </>
        }
        extraCells={(item) => (
          <TableCell>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
              <Typography
                variant="body2"
                color={item.isOverdueOnHold ? 'error' : 'text.primary'}
                fontWeight={item.isOverdueOnHold ? 700 : 400}
              >
                {item.timeInCurrentStatusDays}d
              </Typography>
              {item.isOverdueOnHold && (
                <Tooltip title="Exceeds 14-day hold threshold">
                  <span aria-label="Warning: overdue">⚠️</span>
                </Tooltip>
              )}
            </Box>
          </TableCell>
        )}
      />

      {selected && (
        <WorkItemDetailPanel
          workItemId={selected.id}
          onClose={() => setSelected(null)}
        />
      )}
    </Box>
  )
}

// ── ClosedItemsPage ───────────────────────────────────────────────────────────

export function ClosedItemsPage() {
  const { data: items = [], isLoading } = useWorkItems()
  const [selected, setSelected] = useState<WorkItemListDto | null>(null)

  const closed = items.filter((i) => i.status === 'Completed')

  return (
    <Box>
      <Typography variant="h5" fontWeight={700} gutterBottom>
        Closed Items
      </Typography>
      <WorkItemTable
        items={closed}
        loading={isLoading}
        onRowClick={setSelected}
        extraColumns={<TableCell>Closure Note</TableCell>}
        extraCells={(item) => (
          <TableCell>
            <Typography variant="body2" color="text.secondary" noWrap sx={{ maxWidth: 200 }}>
              {item.closureNote ?? '—'}
            </Typography>
          </TableCell>
        )}
      />
      {selected && (
        <WorkItemDetailPanel
          workItemId={selected.id}
          onClose={() => setSelected(null)}
        />
      )}
    </Box>
  )
}

// ── CancelledItemsPage ────────────────────────────────────────────────────────

export function CancelledItemsPage() {
  const { data: items = [], isLoading } = useWorkItems()
  const [selected, setSelected] = useState<WorkItemListDto | null>(null)

  const cancelled = items.filter((i) => i.status === 'Cancelled')

  return (
    <Box>
      <Typography variant="h5" fontWeight={700} gutterBottom>
        Cancelled Items
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
        Work items that have been cancelled. These remain on record for audit purposes.
      </Typography>
      <WorkItemTable
        items={cancelled}
        loading={isLoading}
        fixedStatus="Cancelled"
        onRowClick={setSelected}
      />
      {selected && (
        <WorkItemDetailPanel
          workItemId={selected.id}
          onClose={() => setSelected(null)}
        />
      )}
    </Box>
  )
}

// ── SettingsPage ───────────────────────────────────────────────────────────────

export function SettingsPage() {
  return (
    <Box>
      <Typography variant="h5" fontWeight={700} gutterBottom>
        Settings
      </Typography>
      <Typography variant="body2" color="text.secondary">
        Settings coming in M4.
      </Typography>
    </Box>
  )
}

