import { memo, useState } from 'react';
import {
  Paper,
  Typography,
  FormControlLabel,
  Switch,
  Alert,
} from '@mui/material';
import PublicIcon from '@mui/icons-material/Public';
import { setOpenAccess } from '../../services/api.service';

interface Props {
  initialEnabled: boolean;
}

export const OpenAccessSection = memo(function OpenAccessSection({ initialEnabled }: Props) {
  const [enabled, setEnabled] = useState(initialEnabled);
  const [error, setError] = useState<string | null>(null);

  const handleToggle = async (checked: boolean) => {
    try {
      setError(null);
      const result = await setOpenAccess(checked);
      setEnabled(result.enabled);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update open access setting');
    }
  };

  return (
    <Paper sx={{ p: 2, mb: 3 }}>
      {error && (
        <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError(null)}>
          {error}
        </Alert>
      )}
      <Typography variant="h6" gutterBottom>
        <PublicIcon sx={{ verticalAlign: 'middle', mr: 1 }} />
        Organization Access
      </Typography>
      <FormControlLabel
        control={
          <Switch
            checked={enabled}
            onChange={(e) => handleToggle(e.target.checked)}
          />
        }
        label="Allow all users in the organization to access the app"
      />
      <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
        {enabled
          ? 'Any user with a @seaboard email can access the app. Only admins in the allowed users list can access this admin tab.'
          : 'Only users in the allowed users list below can access the app.'}
      </Typography>
    </Paper>
  );
});
