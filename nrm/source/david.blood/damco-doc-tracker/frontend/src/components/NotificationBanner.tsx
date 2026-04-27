import { Box, Typography, Button } from '@mui/material';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';

interface NotificationBannerProps {
  count: number;
  onView: () => void;
  onDismiss: () => void;
}

export default function NotificationBanner({ count, onView, onDismiss }: NotificationBannerProps) {
  return (
    <Box
      role="alert"
      sx={{
        display: 'flex',
        alignItems: 'center',
        gap: 1.5,
        px: 2,
        py: 1.5,
        mb: 2,
        bgcolor: '#FFF3E0',
        border: '1px solid #FF9800',
        borderRadius: 1,
        flexWrap: 'wrap',
      }}
    >
      <WarningAmberIcon sx={{ color: '#E65100' }} />
      <Typography variant="body2" sx={{ flex: 1 }}>
        <strong>{count}</strong> document{count !== 1 ? 's' : ''} awaiting response past threshold.
      </Typography>
      <Button size="small" variant="outlined" onClick={onView} sx={{ whiteSpace: 'nowrap' }}>
        View
      </Button>
      <Button size="small" onClick={onDismiss}>
        Dismiss
      </Button>
    </Box>
  );
}
