import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogContentText from '@mui/material/DialogContentText';
import DialogTitle from '@mui/material/DialogTitle';

interface SubmitConfirmDialogProps {
  open: boolean;
  totalHours: number;
  onConfirm: () => void;
  onCancel: () => void;
}

export function SubmitConfirmDialog({
  open,
  totalHours,
  onConfirm,
  onCancel,
}: SubmitConfirmDialogProps) {
  return (
    <Dialog
      open={open}
      onClose={onCancel}
      aria-labelledby="submit-confirm-title"
      slotProps={{
        backdrop: { sx: { backdropFilter: 'blur(4px)' } },
      }}
    >
      <DialogTitle id="submit-confirm-title">Submit Time Entry?</DialogTitle>
      <DialogContent>
        <DialogContentText>
          Once submitted, you cannot edit this entry. Total hours:{' '}
          <strong>{totalHours.toFixed(2)}</strong>
        </DialogContentText>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button onClick={onCancel} color="inherit">
          Cancel
        </Button>
        <Button onClick={onConfirm} variant="contained" color="primary">
          Submit
        </Button>
      </DialogActions>
    </Dialog>
  );
}
