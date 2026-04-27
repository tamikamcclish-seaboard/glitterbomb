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
  Chip,
  Alert,
} from '@mui/material';
import DeleteIcon from '@mui/icons-material/Delete';
import AddIcon from '@mui/icons-material/Add';
import CategoryIcon from '@mui/icons-material/Category';
import type { Domain } from '@polaris-onboarding/shared';

interface Props {
  domains: Domain[];
  groupCountByDomain: Record<number, number>;
  onAddDomain: (name: string) => Promise<Domain>;
  onDeleteDomain: (id: number) => Promise<void>;
  onDomainsChange: (domains: Domain[]) => void;
}

export const DomainsSection = memo(function DomainsSection({
  domains,
  groupCountByDomain,
  onAddDomain,
  onDeleteDomain,
  onDomainsChange,
}: Props) {
  const [name, setName] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleAdd = useCallback(async () => {
    if (!name.trim()) return;
    try {
      setError(null);
      const created = await onAddDomain(name.trim());
      onDomainsChange([...domains, created].sort((a, b) => a.name.localeCompare(b.name)));
      setName('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add domain');
    }
  }, [name, domains, onAddDomain, onDomainsChange]);

  const handleDelete = useCallback(async (id: number) => {
    try {
      setError(null);
      await onDeleteDomain(id);
      onDomainsChange(domains.filter((d) => d.id !== id));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete domain');
    }
  }, [domains, onDeleteDomain, onDomainsChange]);

  return (
    <Paper sx={{ p: 2, mb: 3 }}>
      {error && (
        <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError(null)}>
          {error}
        </Alert>
      )}
      <Typography variant="h6" gutterBottom>
        <CategoryIcon sx={{ verticalAlign: 'middle', mr: 1 }} />
        Domains
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
        Security groups are organized under domains. Create domains first, then add security groups to them.
      </Typography>
      <Box sx={{ display: 'flex', gap: 1, mb: 2 }}>
        <TextField
          size="small"
          label="Domain Name"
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
      {domains.length > 0 ? (
        <List dense>
          {domains.map((d) => {
            const count = groupCountByDomain[d.id] || 0;
            return (
              <ListItem key={d.id}>
                <ListItemText primary={d.name} />
                <ListItemSecondaryAction>
                  <Chip
                    label={`${count} group${count !== 1 ? 's' : ''}`}
                    size="small"
                    variant="outlined"
                    sx={{ mr: 1 }}
                  />
                  <IconButton
                    edge="end"
                    size="small"
                    onClick={() => handleDelete(d.id)}
                  >
                    <DeleteIcon fontSize="small" />
                  </IconButton>
                </ListItemSecondaryAction>
              </ListItem>
            );
          })}
        </List>
      ) : (
        <Typography variant="body2" color="text.secondary">
          No domains configured.
        </Typography>
      )}
    </Paper>
  );
});
