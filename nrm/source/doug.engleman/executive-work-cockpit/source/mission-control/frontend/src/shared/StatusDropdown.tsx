import { useState } from 'react'
import Menu from '@mui/material/Menu'
import MenuItem from '@mui/material/MenuItem'
import ListItemIcon from '@mui/material/ListItemIcon'
import ListItemText from '@mui/material/ListItemText'
import Divider from '@mui/material/Divider'
import Typography from '@mui/material/Typography'
import CheckIcon from '@mui/icons-material/Check'
import { HoldReasonModal } from '../features/work-items/HoldReasonModal'
import { useTransitionWorkItem } from '../hooks/useWorkItemMutations'
import { useToast } from './ToastContext'
import { ALLOWED_TRANSITIONS } from '../types/Enums'
import type { WorkItemStatus } from '../types/Enums'

const ACTIVE_STATES: WorkItemStatus[] = ['Active', 'Delegated', 'Waiting']
const PAUSED_STATES: WorkItemStatus[] = ['On Hold', 'Blocked']
const CLOSED_STATES: WorkItemStatus[] = ['Completed', 'Cancelled']

function groupLabel(status: WorkItemStatus, currentStatus: WorkItemStatus): string {
  if (status === currentStatus) return `${status} (current)`
  return status
}

interface StatusDropdownProps {
  anchorEl: HTMLElement | null
  onClose: () => void
  workItemId: string
  currentStatus: WorkItemStatus
  /** The status prior to On Hold, used to show a "recommended resume" option */
  priorStatus?: WorkItemStatus | null
  itemContext?: {
    assigneeName: string | null
    priority: string
  }
}

export function StatusDropdown({
  anchorEl,
  onClose,
  workItemId,
  currentStatus,
  priorStatus,
  itemContext,
}: StatusDropdownProps) {
  const [holdModalOpen, setHoldModalOpen] = useState(false)
  const transition = useTransitionWorkItem()
  const { showToast } = useToast()

  const validNext = ALLOWED_TRANSITIONS[currentStatus] ?? []

  const handleSelect = async (toStatus: WorkItemStatus) => {
    if (toStatus === 'On Hold') {
      onClose()
      setHoldModalOpen(true)
      return
    }
    try {
      await transition.mutateAsync({ id: workItemId, dto: { toStatus } })
      showToast(`Status changed to ${toStatus}.`, 'success')
    } catch {
      showToast('Failed to change status.', 'error')
    }
    onClose()
  }

  const renderGroup = (label: string, statuses: WorkItemStatus[]) => {
    const candidates = statuses.filter((s) => validNext.includes(s))
    if (candidates.length === 0) return null
    return [
      <li key={`group-${label}`}>
        <Typography
          variant="overline"
          sx={{ px: 2, pt: 1, pb: 0.5, display: 'block', color: 'text.secondary', fontSize: '0.65rem' }}
        >
          {label}
        </Typography>
      </li>,
      ...candidates.map((status) => (
        <MenuItem
          key={status}
          onClick={() => handleSelect(status)}
          disabled={transition.isPending}
        >
          <ListItemIcon sx={{ minWidth: 28 }}>
            {/* No checkmark for valid next states; checkmark only for current */}
          </ListItemIcon>
          <ListItemText>{groupLabel(status, currentStatus)}</ListItemText>
        </MenuItem>
      )),
    ]
  }

  return (
    <>
      <Menu anchorEl={anchorEl} open={!!anchorEl} onClose={onClose}>
        {/* Current status — not selectable */}
        <MenuItem disabled>
          <ListItemIcon sx={{ minWidth: 28 }}>
            <CheckIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText>
            <strong>{currentStatus}</strong> (current)
          </ListItemText>
        </MenuItem>

        {/* Recommended resume from hold */}
        {currentStatus === 'On Hold' && priorStatus && validNext.includes(priorStatus) && (
          <>
            <Divider />
            <li>
              <Typography
                variant="overline"
                sx={{ px: 2, pt: 1, pb: 0.5, display: 'block', color: 'text.secondary', fontSize: '0.65rem' }}
              >
                Recommended
              </Typography>
            </li>
            <MenuItem
              onClick={() => handleSelect(priorStatus)}
              disabled={transition.isPending}
              sx={{ bgcolor: '#e8f4fd', '&:hover': { bgcolor: '#c8e6f8' } }}
            >
              <ListItemIcon sx={{ minWidth: 28 }} />
              <ListItemText
                primary={priorStatus}
                secondary="Resume — restore clock"
              />
            </MenuItem>
          </>
        )}

        <Divider />

        {renderGroup('Active States', ACTIVE_STATES)}
        {renderGroup('Paused', PAUSED_STATES)}
        {renderGroup('Closed', CLOSED_STATES)}

        {validNext.length === 0 && (
          <MenuItem disabled>
            <ListItemText secondary="No valid transitions" />
          </MenuItem>
        )}
      </Menu>

      <HoldReasonModal
        open={holdModalOpen}
        onClose={() => setHoldModalOpen(false)}
        workItemId={workItemId}
        contextSnapshot={
          itemContext
            ? {
                assigneeName: itemContext.assigneeName,
                priority: itemContext.priority,
                status: currentStatus,
              }
            : undefined
        }
      />
    </>
  )
}
