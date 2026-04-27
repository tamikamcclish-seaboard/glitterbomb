import { useState } from 'react';
import {
  Button, Dialog, DialogTitle, DialogContent, DialogActions,
  TextField, CircularProgress, Stack,
} from '@mui/material';
import {
  submitForApproval, approveInvestment, rejectInvestment, returnInvestment,
  forceApproveInvestment, closeInvestment, invalidateInvestment,
} from '../../api/approvals';
import { useAuth } from '../../auth/AuthContext';
import type { InvestmentDetail } from '../../api/investments';

type ActionType = 'submit' | 'approve' | 'deny' | 'return' | 'forceApprove' | 'close' | 'invalidate';

interface ActionConfig {
  label: string;
  color: 'primary' | 'success' | 'error' | 'warning' | 'info';
  variant: 'contained' | 'outlined';
  confirmLabel: string;
  dialogTitle: (arNumber: string) => string;
  commentRequired: boolean;
}

const ACTION_CONFIGS: Record<ActionType, ActionConfig> = {
  submit: {
    label: 'Submit for Approval',
    color: 'primary',
    variant: 'contained',
    confirmLabel: 'Submit',
    dialogTitle: (ar) => `Submit Investment ${ar}?`,
    commentRequired: false,
  },
  approve: {
    label: 'Approve',
    color: 'success',
    variant: 'contained',
    confirmLabel: 'Approve',
    dialogTitle: (ar) => `Approve Investment ${ar}?`,
    commentRequired: false,
  },
  deny: {
    label: 'Deny',
    color: 'error',
    variant: 'contained',
    confirmLabel: 'Deny',
    dialogTitle: (ar) => `Deny Investment ${ar}?`,
    commentRequired: true,
  },
  return: {
    label: 'Return',
    color: 'warning',
    variant: 'contained',
    confirmLabel: 'Return to Requestor',
    dialogTitle: (ar) => `Return Investment ${ar}?`,
    commentRequired: true,
  },
  forceApprove: {
    label: 'Force Approve',
    color: 'warning',
    variant: 'outlined',
    confirmLabel: 'Force Approve',
    dialogTitle: (ar) => `Force Approve Investment ${ar}?`,
    commentRequired: false,
  },
  close: {
    label: 'Close',
    color: 'info',
    variant: 'outlined',
    confirmLabel: 'Close Investment',
    dialogTitle: (ar) => `Close Investment ${ar}?`,
    commentRequired: false,
  },
  invalidate: {
    label: 'Invalidate',
    color: 'error',
    variant: 'outlined',
    confirmLabel: 'Invalidate',
    dialogTitle: (ar) => `Invalidate Investment ${ar}?`,
    commentRequired: false,
  },
};

interface Props {
  investment: InvestmentDetail;
  onActionComplete: () => void;
  onFeedback: (message: string, severity: 'success' | 'error') => void;
}

export default function ApprovalActions({ investment, onActionComplete, onFeedback }: Props) {
  const { helmUser } = useAuth();
  const [openAction, setOpenAction] = useState<ActionType | null>(null);
  const [comment, setComment] = useState('');
  const [processing, setProcessing] = useState(false);

  if (!helmUser) return null;

  const status = investment.status;
  const isAdmin = helmUser.isAdmin;
  const isRequestor = investment.requestor?.id === helmUser.id;

  // Determine if user is an authorized approver for the current step
  const isAuthorizedApprover = (() => {
    if (isAdmin) return true;
    // The step type doesn't expose approver details, so only admins can approve via UI
    return false;
  })();

  // Build the list of visible actions
  const actions: ActionType[] = [];

  if (status === 'unsubmitted' && (isRequestor || isAdmin)) {
    actions.push('submit');
  }

  if (status === 'remanded' && (isRequestor || isAdmin)) {
    actions.push('submit'); // Re-submit
  }

  if (status === 'pending') {
    if (isAuthorizedApprover) {
      actions.push('approve', 'deny', 'return');
    }
    if (isAdmin && !isAuthorizedApprover) {
      actions.push('forceApprove');
    }
  }

  if (status === 'approved' && isAdmin) {
    actions.push('close');
  }

  if (isAdmin && status !== 'closed' && status !== 'invalidated' && !actions.includes('invalidate')) {
    actions.push('invalidate');
  }

  if (actions.length === 0) return null;

  // Override label for re-submit
  const getLabel = (action: ActionType) => {
    if (action === 'submit' && status === 'remanded') return 'Re-submit for Approval';
    return ACTION_CONFIGS[action].label;
  };

  const handleConfirm = async () => {
    if (!openAction) return;
    const config = ACTION_CONFIGS[openAction];
    if (config.commentRequired && !comment.trim()) return;

    setProcessing(true);
    try {
      const trimmed = comment.trim() || undefined;
      switch (openAction) {
        case 'submit':
          await submitForApproval(investment.id);
          break;
        case 'approve':
          await approveInvestment(investment.id, trimmed);
          break;
        case 'deny':
          await rejectInvestment(investment.id, comment.trim());
          break;
        case 'return':
          await returnInvestment(investment.id, comment.trim());
          break;
        case 'forceApprove':
          await forceApproveInvestment(investment.id, trimmed);
          break;
        case 'close':
          await closeInvestment(investment.id, trimmed);
          break;
        case 'invalidate':
          await invalidateInvestment(investment.id, trimmed);
          break;
      }
      onFeedback(`Investment ${config.confirmLabel.toLowerCase()}d successfully`, 'success');
      setOpenAction(null);
      setComment('');
      onActionComplete();
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Action failed';
      onFeedback(message, 'error');
    } finally {
      setProcessing(false);
    }
  };

  const handleClose = () => {
    if (processing) return;
    setOpenAction(null);
    setComment('');
  };

  const activeConfig = openAction ? ACTION_CONFIGS[openAction] : null;

  return (
    <>
      <Stack direction="row" spacing={1}>
        {actions.map((action) => {
          const config = ACTION_CONFIGS[action];
          return (
            <Button
              key={action}
              variant={config.variant}
              color={config.color}
              size="small"
              onClick={() => setOpenAction(action)}
              disabled={processing}
            >
              {getLabel(action)}
            </Button>
          );
        })}
      </Stack>

      <Dialog open={openAction != null} onClose={handleClose} maxWidth="sm" fullWidth>
        {activeConfig && (
          <>
            <DialogTitle>{activeConfig.dialogTitle(investment.arNumber)}</DialogTitle>
            <DialogContent>
              <TextField
                label={activeConfig.commentRequired ? 'Comment (required)' : 'Comment (optional)'}
                multiline
                minRows={3}
                maxRows={6}
                fullWidth
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                required={activeConfig.commentRequired}
                sx={{ mt: 1 }}
                slotProps={{ htmlInput: { maxLength: 2000 } }}
              />
            </DialogContent>
            <DialogActions>
              <Button onClick={handleClose} disabled={processing}>Cancel</Button>
              <Button
                variant="contained"
                color={activeConfig.color}
                onClick={handleConfirm}
                disabled={processing || (activeConfig.commentRequired && !comment.trim())}
                startIcon={processing ? <CircularProgress size={16} color="inherit" /> : undefined}
              >
                {activeConfig.confirmLabel}
              </Button>
            </DialogActions>
          </>
        )}
      </Dialog>
    </>
  );
}
