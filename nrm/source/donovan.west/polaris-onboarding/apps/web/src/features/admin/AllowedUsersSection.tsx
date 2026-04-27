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
  Switch,
  Tooltip,
  Alert,
} from '@mui/material';
import DeleteIcon from '@mui/icons-material/Delete';
import AddIcon from '@mui/icons-material/Add';
import PersonIcon from '@mui/icons-material/Person';

interface AllowedUser {
  id: number;
  email: string;
  name: string | null;
  is_admin: number;
}

interface Props {
  users: AllowedUser[];
  onAddUser: (email: string, name: string) => Promise<void>;
  onDeleteUser: (id: number) => Promise<void>;
  onToggleAdmin: (id: number, isAdmin: boolean) => Promise<void>;
}

export const AllowedUsersSection = memo(function AllowedUsersSection({
  users,
  onAddUser,
  onDeleteUser,
  onToggleAdmin,
}: Props) {
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleAdd = useCallback(async () => {
    if (!email.trim()) return;
    try {
      setError(null);
      await onAddUser(email.trim(), name.trim());
      setEmail('');
      setName('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add user');
    }
  }, [email, name, onAddUser]);

  return (
    <Paper sx={{ p: 2, mb: 3 }}>
      {error && (
        <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError(null)}>
          {error}
        </Alert>
      )}
      <Typography variant="h6" gutterBottom>
        <PersonIcon sx={{ verticalAlign: 'middle', mr: 1 }} />
        Allowed Users
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
        Only users in this list can access the application.
      </Typography>
      <Box sx={{ display: 'flex', gap: 1, mb: 2 }}>
        <TextField
          size="small"
          label="Email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleAdd()}
          sx={{ flexGrow: 1 }}
        />
        <TextField
          size="small"
          label="Name (optional)"
          value={name}
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleAdd()}
          sx={{ width: 200 }}
        />
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={handleAdd}
          disabled={!email.trim()}
        >
          Add
        </Button>
      </Box>
      {users.length > 0 ? (
        <List dense>
          <ListItem sx={{ borderBottom: '1px solid', borderColor: 'divider' }}>
            <ListItemText
              primary={<Typography variant="subtitle2">User</Typography>}
            />
            <ListItemSecondaryAction>
              <Typography variant="subtitle2" component="span" sx={{ mr: 2 }}>Admin</Typography>
              <Typography variant="subtitle2" component="span">Delete</Typography>
            </ListItemSecondaryAction>
          </ListItem>
          {users.map((u) => (
            <ListItem key={u.id}>
              <ListItemText
                primary={
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    {u.email}
                    {u.is_admin === 1 && (
                      <Chip label="Admin" size="small" color="primary" variant="outlined" />
                    )}
                  </Box>
                }
                secondary={u.name || undefined}
              />
              <ListItemSecondaryAction>
                <Tooltip title={u.is_admin === 1 ? 'Revoke admin' : 'Grant admin'}>
                  <Switch
                    size="small"
                    checked={u.is_admin === 1}
                    onChange={(e) => onToggleAdmin(u.id, e.target.checked)}
                  />
                </Tooltip>
                <IconButton
                  edge="end"
                  size="small"
                  onClick={() => onDeleteUser(u.id)}
                >
                  <DeleteIcon fontSize="small" />
                </IconButton>
              </ListItemSecondaryAction>
            </ListItem>
          ))}
        </List>
      ) : (
        <Typography variant="body2" color="text.secondary">
          No allowed users configured.
        </Typography>
      )}
    </Paper>
  );
});
