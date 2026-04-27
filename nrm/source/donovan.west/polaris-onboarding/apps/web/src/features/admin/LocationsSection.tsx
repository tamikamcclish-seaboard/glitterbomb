import { memo, useState, useCallback } from 'react';
import {
  Paper,
  Typography,
  List,
  ListItem,
  ListItemText,
  ListItemSecondaryAction,
  IconButton,
  TextField,
  Button,
  Box,
  Alert,
} from '@mui/material';
import DeleteIcon from '@mui/icons-material/Delete';
import AddIcon from '@mui/icons-material/Add';
import PlaceIcon from '@mui/icons-material/Place';

interface Location {
  id: number;
  name: string;
}

interface Props {
  locations: Location[];
  onAddLocation: (name: string) => Promise<void>;
  onDeleteLocation: (id: number) => Promise<void>;
}

export const LocationsSection = memo(function LocationsSection({
  locations,
  onAddLocation,
  onDeleteLocation,
}: Props) {
  const [name, setName] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleAdd = useCallback(async () => {
    if (!name.trim()) return;
    try {
      setError(null);
      await onAddLocation(name.trim());
      setName('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add location');
    }
  }, [name, onAddLocation]);

  return (
    <Paper sx={{ p: 2, mb: 3 }}>
      {error && (
        <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError(null)}>
          {error}
        </Alert>
      )}
      <Typography variant="h6" gutterBottom>
        <PlaceIcon sx={{ verticalAlign: 'middle', mr: 1 }} />
        Locations
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
        Manage the list of locations available in the onboarding form.
      </Typography>
      <Box sx={{ display: 'flex', gap: 1, mb: 2 }}>
        <TextField
          size="small"
          label="Location Name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleAdd()}
          sx={{ flexGrow: 1 }}
        />
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={handleAdd}
          disabled={!name.trim()}
        >
          Add
        </Button>
      </Box>
      {locations.length > 0 ? (
        <List dense sx={{ maxHeight: 300, overflow: 'auto' }}>
          {locations.map((loc) => (
            <ListItem key={loc.id}>
              <ListItemText primary={loc.name} />
              <ListItemSecondaryAction>
                <IconButton
                  edge="end"
                  size="small"
                  onClick={() => onDeleteLocation(loc.id)}
                >
                  <DeleteIcon fontSize="small" />
                </IconButton>
              </ListItemSecondaryAction>
            </ListItem>
          ))}
        </List>
      ) : (
        <Typography variant="body2" color="text.secondary">
          No locations configured.
        </Typography>
      )}
    </Paper>
  );
});
