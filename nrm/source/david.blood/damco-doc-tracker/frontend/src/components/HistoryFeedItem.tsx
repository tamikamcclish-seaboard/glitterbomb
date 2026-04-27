import { Box, Typography } from '@mui/material';
import HistoryIcon from '@mui/icons-material/History';
import { format } from 'date-fns';
import type { StatusHistoryEntry } from '../types/document';

interface HistoryFeedItemProps {
  entry: StatusHistoryEntry;
}

export default function HistoryFeedItem({ entry }: HistoryFeedItemProps) {
  return (
    <Box sx={{ display: 'flex', gap: 1.5, py: 1.5, borderBottom: '1px solid', borderColor: 'divider' }}>
      <HistoryIcon sx={{ color: 'primary.main', fontSize: 20, mt: 0.25 }} />
      <Box sx={{ flex: 1 }}>
        <Typography variant="body2">
          <strong>{entry.changedBy}</strong> changed status to <strong>{entry.status}</strong>
        </Typography>
        {entry.comment && (
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5, fontStyle: 'italic' }}>
            &ldquo;{entry.comment}&rdquo;
          </Typography>
        )}
        <Typography variant="caption" color="text.secondary">
          {format(new Date(entry.changedAt), 'MMM d, yyyy h:mm a')}
        </Typography>
      </Box>
    </Box>
  );
}
