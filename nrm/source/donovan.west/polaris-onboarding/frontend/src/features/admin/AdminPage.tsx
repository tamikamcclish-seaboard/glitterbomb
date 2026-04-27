import { useState } from 'react';
import {
  Box,
  Typography,
  Paper,
  List,
  ListItem,
  ListItemText,
  ListItemSecondaryAction,
  IconButton,
  TextField,
  Button,
  Chip,
  Accordion,
  AccordionSummary,
  AccordionDetails,
  Alert,
  CircularProgress,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogContentText,
  DialogActions,
} from '@mui/material';
import DeleteIcon from '@mui/icons-material/Delete';
import AddIcon from '@mui/icons-material/Add';
import DownloadIcon from '@mui/icons-material/Download';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import GroupIcon from '@mui/icons-material/Group';
import PersonIcon from '@mui/icons-material/Person';
import PlaceIcon from '@mui/icons-material/Place';
import { useSecurityGroups } from './useSecurityGroups';
import { useAllowedUsers } from './useAllowedUsers';
import { useLocations } from './useLocations';

export default function AdminPage() {
  const {
    groups,
    loading,
    error,
    handleAddGroup,
    handleDeleteGroup,
    handleAddApprover,
    handleRemoveApprover,
  } = useSecurityGroups();

  const {
    users: allowedUsers,
    loading: usersLoading,
    error: usersError,
    handleAddUser,
    handleDeleteUser,
  } = useAllowedUsers();

  const {
    locations,
    loading: locationsLoading,
    error: locationsError,
    handleAddLocation,
    handleDeleteLocation,
  } = useLocations();

  const [newGroupName, setNewGroupName] = useState('');
  const [newUserEmail, setNewUserEmail] = useState('');
  const [newUserName, setNewUserName] = useState('');
  const [newLocationName, setNewLocationName] = useState('');
  const [approverInputs, setApproverInputs] = useState<Record<number, string>>(
    {}
  );
  const [actionError, setActionError] = useState<string | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<{
    id: number;
    name: string;
  } | null>(null);

  const onAddGroup = async () => {
    if (!newGroupName.trim()) return;
    try {
      setActionError(null);
      await handleAddGroup(newGroupName.trim());
      setNewGroupName('');
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Failed to add group'
      );
    }
  };

  const onAddUser = async () => {
    if (!newUserEmail.trim()) return;
    try {
      setActionError(null);
      await handleAddUser(newUserEmail.trim(), newUserName.trim());
      setNewUserEmail('');
      setNewUserName('');
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Failed to add user'
      );
    }
  };

  const onAddLocation = async () => {
    if (!newLocationName.trim()) return;
    try {
      setActionError(null);
      await handleAddLocation(newLocationName.trim());
      setNewLocationName('');
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Failed to add location'
      );
    }
  };

  const exportGroupsCsv = () => {
    const rows = ['Security Group,Approver Email'];
    for (const group of groups) {
      if (group.approvers.length === 0) {
        rows.push(`"${group.name.replace(/"/g, '""')}"`);
      } else {
        for (const approver of group.approvers) {
          rows.push(`"${group.name.replace(/"/g, '""')}","${approver.email.replace(/"/g, '""')}"`);
        }
      }
    }
    const blob = new Blob([rows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'security-groups.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const onDeleteGroup = async () => {
    if (!deleteConfirm) return;
    try {
      setActionError(null);
      await handleDeleteGroup(deleteConfirm.id);
      setDeleteConfirm(null);
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Failed to delete group'
      );
      setDeleteConfirm(null);
    }
  };

  const onAddApprover = async (groupId: number) => {
    const email = approverInputs[groupId]?.trim();
    if (!email) return;
    try {
      setActionError(null);
      await handleAddApprover(groupId, email);
      setApproverInputs((prev) => ({ ...prev, [groupId]: '' }));
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Failed to add approver'
      );
    }
  };

  if (loading || usersLoading || locationsLoading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', mt: 8 }}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box sx={{ maxWidth: 800, mx: 'auto', mt: 4, mb: 4 }}>
      <Typography variant="h4" gutterBottom>
        Administration
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
        Manage security groups, approvers, allowed users, and locations.
      </Typography>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}
      {usersError && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {usersError}
        </Alert>
      )}
      {locationsError && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {locationsError}
        </Alert>
      )}
      {actionError && (
        <Alert severity="error" sx={{ mb: 2 }} onClose={() => setActionError(null)}>
          {actionError}
        </Alert>
      )}

      {/* Allowed Users */}
      <Paper sx={{ p: 2, mb: 3 }}>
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
            value={newUserEmail}
            onChange={(e) => setNewUserEmail(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && onAddUser()}
            sx={{ flexGrow: 1 }}
          />
          <TextField
            size="small"
            label="Name (optional)"
            value={newUserName}
            onChange={(e) => setNewUserName(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && onAddUser()}
            sx={{ width: 200 }}
          />
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={onAddUser}
            disabled={!newUserEmail.trim()}
          >
            Add
          </Button>
        </Box>
        {allowedUsers.length > 0 ? (
          <List dense>
            {allowedUsers.map((u) => (
              <ListItem key={u.id}>
                <ListItemText
                  primary={u.email}
                  secondary={u.name || undefined}
                />
                <ListItemSecondaryAction>
                  <IconButton
                    edge="end"
                    size="small"
                    onClick={() => handleDeleteUser(u.id)}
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

      {/* Add new group */}
      <Paper sx={{ p: 2, mb: 3 }}>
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
            value={newLocationName}
            onChange={(e) => setNewLocationName(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && onAddLocation()}
            sx={{ flexGrow: 1 }}
          />
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={onAddLocation}
            disabled={!newLocationName.trim()}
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
                    onClick={() => handleDeleteLocation(loc.id)}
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

      {/* Add new security group */}
      <Paper sx={{ p: 2, mb: 3 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1 }}>
          <Typography variant="h6">Add Security Group</Typography>
          <Button
            size="small"
            variant="outlined"
            startIcon={<DownloadIcon />}
            onClick={exportGroupsCsv}
            disabled={groups.length === 0}
          >
            Export CSV
          </Button>
        </Box>
        <Box sx={{ display: 'flex', gap: 1 }}>
          <TextField
            size="small"
            label="Group Name"
            value={newGroupName}
            onChange={(e) => setNewGroupName(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && onAddGroup()}
            sx={{ flexGrow: 1 }}
          />
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={onAddGroup}
            disabled={!newGroupName.trim()}
          >
            Add
          </Button>
        </Box>
      </Paper>

      {/* Security groups list */}
      {groups.map((group) => (
        <Accordion key={group.id} defaultExpanded={false}>
          <AccordionSummary expandIcon={<ExpandMoreIcon />}>
            <Box
              sx={{
                display: 'flex',
                alignItems: 'center',
                gap: 1,
                width: '100%',
                pr: 2,
              }}
            >
              <GroupIcon color="primary" />
              <Typography sx={{ flexGrow: 1 }}>{group.name}</Typography>
              <Chip
                label={`${group.approvers.length} approver${group.approvers.length !== 1 ? 's' : ''}`}
                size="small"
                color={group.approvers.length > 0 ? 'primary' : 'default'}
                variant="outlined"
              />
            </Box>
          </AccordionSummary>
          <AccordionDetails>
            {/* Approvers list */}
            {group.approvers.length > 0 ? (
              <List dense>
                {group.approvers.map((approver) => (
                  <ListItem key={approver.id}>
                    <ListItemText primary={approver.email} />
                    <ListItemSecondaryAction>
                      <IconButton
                        edge="end"
                        size="small"
                        onClick={() =>
                          handleRemoveApprover(group.id, approver.id)
                        }
                      >
                        <DeleteIcon fontSize="small" />
                      </IconButton>
                    </ListItemSecondaryAction>
                  </ListItem>
                ))}
              </List>
            ) : (
              <Typography
                variant="body2"
                color="text.secondary"
                sx={{ mb: 2 }}
              >
                No approvers configured.
              </Typography>
            )}

            {/* Add approver */}
            <Box sx={{ display: 'flex', gap: 1, mt: 1 }}>
              <TextField
                size="small"
                label="Approver Email"
                type="email"
                value={approverInputs[group.id] || ''}
                onChange={(e) =>
                  setApproverInputs((prev) => ({
                    ...prev,
                    [group.id]: e.target.value,
                  }))
                }
                onKeyDown={(e) => e.key === 'Enter' && onAddApprover(group.id)}
                sx={{ flexGrow: 1 }}
              />
              <Button
                size="small"
                variant="outlined"
                onClick={() => onAddApprover(group.id)}
                disabled={!approverInputs[group.id]?.trim()}
              >
                Add
              </Button>
            </Box>

            {/* Delete group */}
            <Box sx={{ mt: 2, pt: 2, borderTop: '1px solid #eee' }}>
              <Button
                size="small"
                color="error"
                startIcon={<DeleteIcon />}
                onClick={() =>
                  setDeleteConfirm({ id: group.id, name: group.name })
                }
              >
                Delete Group
              </Button>
            </Box>
          </AccordionDetails>
        </Accordion>
      ))}

      {groups.length === 0 && (
        <Alert severity="info">
          No security groups configured. Add one above.
        </Alert>
      )}

      {/* Delete confirmation dialog */}
      <Dialog
        open={!!deleteConfirm}
        onClose={() => setDeleteConfirm(null)}
      >
        <DialogTitle>Delete Security Group</DialogTitle>
        <DialogContent>
          <DialogContentText>
            Are you sure you want to delete &quot;{deleteConfirm?.name}&quot;?
            This will also remove all associated approvers.
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteConfirm(null)}>Cancel</Button>
          <Button onClick={onDeleteGroup} color="error" variant="contained">
            Delete
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
