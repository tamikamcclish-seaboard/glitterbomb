import Chip from '@mui/material/Chip';
import CircularProgress from '@mui/material/CircularProgress';
import CloudDoneRoundedIcon from '@mui/icons-material/CloudDoneRounded';
import ErrorRoundedIcon from '@mui/icons-material/ErrorRounded';
import { format } from 'date-fns';
import type { SaveStatus } from '../hooks/useAutoSave';

interface SaveIndicatorProps {
  saveStatus: SaveStatus;
  lastSavedAt: Date | null;
}

function SaveIndicator({ saveStatus, lastSavedAt }: SaveIndicatorProps) {
  if (saveStatus === 'idle') {
    return null;
  }

  if (saveStatus === 'saving') {
    return <Chip size="small" icon={<CircularProgress size={16} />} label="Saving…" />;
  }

  if (saveStatus === 'error') {
    return <Chip size="small" icon={<ErrorRoundedIcon />} label="Changes not saved" color="error" />;
  }

  const timeLabel = lastSavedAt ? `Saved at ${format(lastSavedAt, 'h:mm a')}` : 'Saved';
  return <Chip size="small" icon={<CloudDoneRoundedIcon />} label={timeLabel} color="success" />;
}

export default SaveIndicator;
