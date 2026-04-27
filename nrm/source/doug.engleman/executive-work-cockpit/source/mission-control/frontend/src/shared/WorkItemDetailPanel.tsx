import { useEffect, useState } from 'react'
import Box from '@mui/material/Box'
import Divider from '@mui/material/Divider'
import Drawer from '@mui/material/Drawer'
import IconButton from '@mui/material/IconButton'
import Typography from '@mui/material/Typography'
import Button from '@mui/material/Button'
import Stack from '@mui/material/Stack'
import Tooltip from '@mui/material/Tooltip'
import CircularProgress from '@mui/material/CircularProgress'
import TextField from '@mui/material/TextField'
import CloseIcon from '@mui/icons-material/Close'
import EditIcon from '@mui/icons-material/Edit'
import CheckIcon from '@mui/icons-material/Check'
import CancelOutlinedIcon from '@mui/icons-material/CancelOutlined'
import PersonIcon from '@mui/icons-material/Person'
import WarningAmberIcon from '@mui/icons-material/WarningAmber'
import { format, parseISO } from 'date-fns'
import { useWorkItem } from '../hooks/useWorkItems'
import { useTransitionWorkItem, useUpdateWorkItem } from '../hooks/useWorkItemMutations'
import { useHasRole } from '../hooks/useSwaUser'
import { useToast } from './ToastContext'
import { StatusChip } from './StatusChip'
import { PriorityChip } from './PriorityChip'
import { AgingBandBar } from './AgingBand'
import { StatusDropdown } from './StatusDropdown'
import { LogUpdateModal } from '../features/work-items/LogUpdateModal'
import type { WorkItemStatus, WorkItemPriority, AgingBand } from '../types/Enums'
import type { UpdateLogEntryDto } from '../types/WorkItem'

interface WorkItemDetailPanelProps {
  workItemId: string | null
  onClose: () => void
}

export function WorkItemDetailPanel({
  workItemId,
  onClose,
}: WorkItemDetailPanelProps) {
  const { data: item, isLoading } = useWorkItem(workItemId ?? undefined)
  const [logUpdateOpen, setLogUpdateOpen] = useState(false)
  const [statusAnchorEl, setStatusAnchorEl] = useState<HTMLElement | null>(null)
  const [confirmCancel, setConfirmCancel] = useState(false)
  const [editingTitle, setEditingTitle] = useState(false)
  const [titleDraft, setTitleDraft] = useState('')
  const transitionItem = useTransitionWorkItem()
  const updateItem = useUpdateWorkItem()
  const isExecutive = useHasRole('Executive')
  const isDelegate = useHasRole('Delegate')
  const canEdit = isExecutive || isDelegate
  const { showToast } = useToast()

  const startEditTitle = () => {
    setTitleDraft(item?.title ?? '')
    setEditingTitle(true)
  }

  const saveTitle = async () => {
    if (!item || !titleDraft.trim() || titleDraft.trim() === item.title) {
      setEditingTitle(false)
      return
    }
    try {
      await updateItem.mutateAsync({ id: item.id, dto: { title: titleDraft.trim() } })
      showToast('Title updated.', 'success')
    } catch {
      showToast('Failed to update title.', 'error')
    } finally {
      setEditingTitle(false)
    }
  }

  const handleCancel = async () => {
    if (!item) return
    try {
      await transitionItem.mutateAsync({ id: item.id, dto: { toStatus: 'Cancelled' } })
      showToast('Work item cancelled.', 'success')
      onClose()
    } catch {
      showToast('Failed to cancel work item.', 'error')
    } finally {
      setConfirmCancel(false)
    }
  }

  // Close on Escape
  useEffect(() => {
    if (!workItemId) return
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [workItemId, onClose])

  return (
    <Drawer
      anchor="right"
      open={!!workItemId}
      onClose={onClose}
      slotProps={{
        backdrop: { sx: { backdropFilter: 'blur(2px)' } },
      }}
      PaperProps={{
        sx: {
          width: { xs: '100%', sm: 560 },
          top: '64px',
          height: 'calc(100% - 64px)',
          display: 'flex',
          flexDirection: 'column',
        },
      }}
    >
      {/* Panel Header */}
      <Box
        sx={{
          background: 'linear-gradient(135deg, #01397a, #02519B)',
          color: '#fff',
          px: 3,
          py: 2,
          flexShrink: 0,
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1 }}>
          <Box sx={{ flex: 1 }}>
            {item && (
              <>
                {editingTitle ? (
                  <Stack direction="row" alignItems="center" spacing={0.5} sx={{ mb: 0.5 }}>
                    <TextField
                      value={titleDraft}
                      onChange={(e) => setTitleDraft(e.target.value)}
                      onKeyDown={(e) => { if (e.key === 'Enter') saveTitle(); if (e.key === 'Escape') setEditingTitle(false) }}
                      variant="standard"
                      autoFocus
                      fullWidth
                      inputProps={{ maxLength: 200 }}
                      sx={{
                        '& .MuiInput-root': { color: '#fff' },
                        '& .MuiInput-underline:before': { borderBottomColor: 'rgba(255,255,255,0.5)' },
                        '& .MuiInput-underline:after': { borderBottomColor: '#fff' },
                      }}
                    />
                    <IconButton size="small" onClick={saveTitle} disabled={updateItem.isPending} sx={{ color: '#fff' }}>
                      <CheckIcon fontSize="small" />
                    </IconButton>
                    <IconButton size="small" onClick={() => setEditingTitle(false)} sx={{ color: '#fff' }}>
                      <CancelOutlinedIcon fontSize="small" />
                    </IconButton>
                  </Stack>
                ) : (
                  <Stack direction="row" alignItems="flex-start" spacing={0.5} sx={{ mb: 0.5 }}>
                    <Typography variant="h6" fontWeight={700} lineHeight={1.3} sx={{ flex: 1 }}>
                      {item.title}
                    </Typography>
                    {canEdit && !['Completed', 'Cancelled'].includes(item.status) && (
                      <Tooltip title="Edit title">
                        <IconButton size="small" onClick={startEditTitle} sx={{ color: 'rgba(255,255,255,0.7)', mt: -0.25 }}>
                          <EditIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    )}
                  </Stack>
                )}
                <Typography variant="caption" sx={{ opacity: 0.8 }}>
                  {item.sourceOrigin ?? 'No source'}
                </Typography>
                <Stack direction="row" spacing={1} mt={1}>
                  <StatusChip status={item.status as WorkItemStatus} />
                  <PriorityChip priority={item.priority as WorkItemPriority} />
                </Stack>
              </>
            )}
          </Box>
          <IconButton
            onClick={onClose}
            aria-label="Close panel"
            sx={{ color: '#fff', mt: -0.5 }}
          >
            <CloseIcon />
          </IconButton>
        </Box>
      </Box>

      {/* Content */}
      <Box sx={{ flex: 1, overflowY: 'auto', px: 3, py: 2 }}>
        {isLoading && (
          <Box display="flex" justifyContent="center" mt={4}>
            <CircularProgress size={32} />
          </Box>
        )}

        {item && (
          <>
            {/* Aging metrics */}
            <AgingBandBar band={item.agingBand as AgingBand} height={6} />
            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: 'repeat(4, 1fr)',
                gap: 1,
                mt: 1,
                mb: 2,
              }}
            >
              <MetricCell label="Total Age" value={`${item.totalLifecycleDays}d`} />
              <MetricCell label="Active Time" value={`${item.totalActiveTimeDays}d`} />
              <MetricCell label="In Status" value={`${item.timeInCurrentStatusDays}d`} />
              <MetricCell label="Hold Cycles" value={String(item.holdCycleCount)} />
            </Box>

            <Divider sx={{ mb: 2 }} />

            {/* Assignee + decay indicator */}
            <Stack direction="row" alignItems="center" spacing={1} mb={2}>
              <PersonIcon fontSize="small" color="action" />
              <Typography variant="body2">
                {item.assigneeName ?? 'Unassigned'}
              </Typography>
              {item.isDecay && (
                <Tooltip title={`Last update: ${item.daysSinceLastUpdate ?? '?'} days ago`}>
                  <Stack direction="row" alignItems="center" spacing={0.5} sx={{ color: '#fb8c00' }}>
                    <WarningAmberIcon fontSize="small" />
                    <Typography variant="caption" fontWeight={700}>
                      Decay
                    </Typography>
                  </Stack>
                </Tooltip>
              )}
            </Stack>

            {/* Due Date — hidden for On Hold, Completed, Cancelled */}
            {item.dueDate && !['On Hold', 'Completed', 'Cancelled'].includes(item.status) && (
              <Box mb={2}>
                <Typography variant="subtitle2" fontWeight={700} mb={0.5}>
                  Due Date
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  {format(parseISO(item.dueDate), 'MMM d, yyyy')}
                </Typography>
              </Box>
            )}

            {/* Description */}
            {item.description && (
              <>
                <Typography variant="subtitle2" fontWeight={700} mb={0.5}>
                  Description
                </Typography>
                <Typography variant="body2" color="text.secondary" mb={2} sx={{ whiteSpace: 'pre-wrap' }}>
                  {item.description}
                </Typography>
              </>
            )}

            {/* Closure note */}
            {item.closureNote && (
              <>
                <Typography variant="subtitle2" fontWeight={700} mb={0.5}>
                  Closure Note
                </Typography>
                <Typography variant="body2" color="text.secondary" mb={2}>
                  {item.closureNote}
                </Typography>
              </>
            )}

            <Divider sx={{ mb: 2 }} />

            {/* Update log */}
            <Typography variant="subtitle2" fontWeight={700} mb={1}>
              Update Log
            </Typography>
            {item.updateLog.length === 0 ? (
              <Typography variant="body2" color="text.disabled">
                No updates yet.
              </Typography>
            ) : (
              <Stack spacing={1}>
                {item.updateLog.map((entry) => (
                  <UpdateLogItem key={entry.id} entry={entry} />
                ))}
              </Stack>
            )}
          </>
        )}
      </Box>

      {/* Footer actions */}
      {item && (
        <Box
          sx={{
            px: 3,
            py: 2,
            borderTop: '1px solid',
            borderColor: 'divider',
            display: 'flex',
            gap: 1,
            flexShrink: 0,
          }}
        >
          <Button
            variant="contained"
            size="small"
            onClick={() => setLogUpdateOpen(true)}
            disabled={['Completed', 'Cancelled'].includes(item.status)}
          >
            Log Update
          </Button>
          <Button
            variant="outlined"
            size="small"
            onClick={(e) => setStatusAnchorEl(e.currentTarget)}
            disabled={['Completed', 'Cancelled'].includes(item.status)}
          >
            Change Status
          </Button>

          {isExecutive && !['Completed', 'Cancelled'].includes(item.status) && (
            <Box sx={{ ml: 'auto' }}>
              {confirmCancel ? (
                <Stack direction="row" spacing={1}>
                  <Button
                    variant="contained"
                    color="error"
                    size="small"
                    onClick={handleCancel}
                    disabled={transitionItem.isPending}
                  >
                    {transitionItem.isPending ? <CircularProgress size={16} color="inherit" /> : 'Confirm Cancel'}
                  </Button>
                  <Button size="small" onClick={() => setConfirmCancel(false)}>Back</Button>
                </Stack>
              ) : (
                <Button
                  variant="outlined"
                  color="error"
                  size="small"
                  onClick={() => setConfirmCancel(true)}
                >
                  Cancel Item
                </Button>
              )}
            </Box>
          )}
        </Box>
      )}

      {/* Modals */}
      {item && (
        <>
          <LogUpdateModal
            open={logUpdateOpen}
            onClose={() => setLogUpdateOpen(false)}
            workItemId={item.id}
            currentStatus={item.status as WorkItemStatus}
          />
          <StatusDropdown
            anchorEl={statusAnchorEl}
            onClose={() => setStatusAnchorEl(null)}
            workItemId={item.id}
            currentStatus={item.status as WorkItemStatus}
            priorStatus={
              item.status === 'On Hold'
                ? (item.statusHistories
                    .filter((h) => h.toStatus === 'On Hold')
                    .sort((a, b) => new Date(b.transitionedAt).getTime() - new Date(a.transitionedAt).getTime())[0]
                    ?.fromStatus as WorkItemStatus | null) ?? null
                : null
            }
            itemContext={{
              assigneeName: item.assigneeName,
              priority: item.priority,
            }}
          />
        </>
      )}
    </Drawer>
  )
}

function MetricCell({ label, value }: { label: string; value: string }) {
  return (
    <Box sx={{ textAlign: 'center' }}>
      <Typography variant="h6" fontWeight={700} lineHeight={1}>
        {value}
      </Typography>
      <Typography variant="caption" color="text.secondary">
        {label}
      </Typography>
    </Box>
  )
}

function UpdateLogItem({ entry }: { entry: UpdateLogEntryDto }) {
  const isSystem = entry.entryType !== 'UserUpdate'
  return (
    <Box
      sx={{
        borderLeft: '3px solid',
        borderColor: isSystem ? 'primary.main' : 'grey.300',
        pl: 1.5,
        py: 0.5,
      }}
    >
      <Typography variant="caption" color="text.secondary">
        {entry.authorDisplayName} ·{' '}
        {format(parseISO(entry.createdAt), 'MMM d, yyyy h:mm a')}
      </Typography>
      <Typography variant="body2" sx={{ mt: 0.25 }}>
        {entry.entryText}
      </Typography>
    </Box>
  )
}
