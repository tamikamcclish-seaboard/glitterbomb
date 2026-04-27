import { Modal } from './ui/Modal';
import { PrimaryButton } from './ui/PrimaryButton';
import { SecondaryButton } from './ui/SecondaryButton';

interface DeleteConfirmDialogProps {
  open: boolean;
  nodeName: string;
  linksCount: number;
  groupsCount: number;
  onConfirm: () => void;
  onCancel: () => void;
}

export function DeleteConfirmDialog({
  open,
  nodeName,
  linksCount,
  groupsCount,
  onConfirm,
  onCancel,
}: DeleteConfirmDialogProps) {
  return (
    <Modal
      open={open}
      onClose={onCancel}
      title={`🗑️ Delete "${nodeName}"?`}
      footer={
        <>
          <SecondaryButton onClick={onCancel}>Cancel</SecondaryButton>
          <PrimaryButton
            onClick={onConfirm}
            style={{ background: 'var(--error)' }}
          >
            Delete
          </PrimaryButton>
        </>
      }
    >
      <p style={{ fontSize: 14, color: 'var(--body)', lineHeight: 1.6 }}>
        {linksCount > 0 || groupsCount > 0 ? (
          <>
            This group contains {linksCount} link{linksCount !== 1 ? 's' : ''} and{' '}
            {groupsCount} sub-group{groupsCount !== 1 ? 's' : ''}. All contents will be
            permanently removed.
          </>
        ) : (
          'This item will be permanently removed.'
        )}
      </p>
    </Modal>
  );
}
