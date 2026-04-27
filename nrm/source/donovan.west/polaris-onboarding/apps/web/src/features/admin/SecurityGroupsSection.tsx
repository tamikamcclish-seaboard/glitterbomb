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
  Accordion,
  AccordionSummary,
  AccordionDetails,
  Alert,
  MenuItem,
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
import CategoryIcon from '@mui/icons-material/Category';
import type { Domain, SecurityGroup, Approver } from '@polaris-onboarding/shared';

interface Props {
  groups: SecurityGroup[];
  domains: Domain[];
  onAddGroup: (domainId: number, name: string) => Promise<void>;
  onDeleteGroup: (id: number) => Promise<void>;
  onAddApprover: (groupId: number, email: string) => Promise<void>;
  onRemoveApprover: (groupId: number, approverId: number) => Promise<void>;
}

export const SecurityGroupsSection = memo(function SecurityGroupsSection({
  groups,
  domains,
  onAddGroup,
  onDeleteGroup,
  onAddApprover,
  onRemoveApprover,
}: Props) {
  const [newGroupName, setNewGroupName] = useState('');
  const [newGroupDomainId, setNewGroupDomainId] = useState('');
  const [approverInputs, setApproverInputs] = useState<Record<number, string>>({});
  const [deleteConfirm, setDeleteConfirm] = useState<{ id: number; name: string } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleAddGroup = useCallback(async () => {
    if (!newGroupName.trim() || !newGroupDomainId) return;
    try {
      setError(null);
      await onAddGroup(Number(newGroupDomainId), newGroupName.trim());
      setNewGroupName('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add group');
    }
  }, [newGroupName, newGroupDomainId, onAddGroup]);

  const handleDeleteGroup = useCallback(async () => {
    if (!deleteConfirm) return;
    try {
      setError(null);
      await onDeleteGroup(deleteConfirm.id);
      setDeleteConfirm(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete group');
      setDeleteConfirm(null);
    }
  }, [deleteConfirm, onDeleteGroup]);

  const handleAddApprover = useCallback(async (groupId: number) => {
    const email = approverInputs[groupId]?.trim();
    if (!email) return;
    try {
      setError(null);
      await onAddApprover(groupId, email);
      setApproverInputs((prev) => ({ ...prev, [groupId]: '' }));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add approver');
    }
  }, [approverInputs, onAddApprover]);

  const exportGroupsCsv = useCallback(() => {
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
  }, [groups]);

  return (
    <>
      {error && (
        <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError(null)}>
          {error}
        </Alert>
      )}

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
            select
            size="small"
            label="Domain"
            value={newGroupDomainId}
            onChange={(e) => setNewGroupDomainId(e.target.value)}
            sx={{ width: 200 }}
          >
            <MenuItem value="">
              <em>Select domain</em>
            </MenuItem>
            {domains.map((d) => (
              <MenuItem key={d.id} value={String(d.id)}>
                {d.name}
              </MenuItem>
            ))}
          </TextField>
          <TextField
            size="small"
            label="Group Name"
            value={newGroupName}
            onChange={(e) => setNewGroupName(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleAddGroup()}
            sx={{ flexGrow: 1 }}
          />
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={handleAddGroup}
            disabled={!newGroupName.trim() || !newGroupDomainId}
          >
            Add
          </Button>
        </Box>
      </Paper>

      {/* Security groups by domain */}
      {domains.map((domain) => {
        const domainGroups = groups.filter((g) => g.domainId === domain.id);
        if (domainGroups.length === 0) return null;
        return (
          <Box key={domain.id} sx={{ mb: 3 }}>
            <Typography variant="subtitle1" sx={{ fontWeight: 'bold', mb: 1 }}>
              <CategoryIcon sx={{ verticalAlign: 'middle', mr: 0.5, fontSize: 20 }} />
              {domain.name}
            </Typography>
            {domainGroups.map((group) => (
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
                  {group.approvers.length > 0 ? (
                    <List dense>
                      {group.approvers.map((approver: Approver) => (
                        <ListItem key={approver.id}>
                          <ListItemText primary={approver.email} />
                          <ListItemSecondaryAction>
                            <IconButton
                              edge="end"
                              size="small"
                              onClick={() => onRemoveApprover(group.id, approver.id)}
                            >
                              <DeleteIcon fontSize="small" />
                            </IconButton>
                          </ListItemSecondaryAction>
                        </ListItem>
                      ))}
                    </List>
                  ) : (
                    <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                      No approvers configured.
                    </Typography>
                  )}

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
                      onKeyDown={(e) => e.key === 'Enter' && handleAddApprover(group.id)}
                      sx={{ flexGrow: 1 }}
                    />
                    <Button
                      size="small"
                      variant="outlined"
                      onClick={() => handleAddApprover(group.id)}
                      disabled={!approverInputs[group.id]?.trim()}
                    >
                      Add
                    </Button>
                  </Box>

                  <Box sx={{ mt: 2, pt: 2, borderTop: '1px solid #eee' }}>
                    <Button
                      size="small"
                      color="error"
                      startIcon={<DeleteIcon />}
                      onClick={() => setDeleteConfirm({ id: group.id, name: group.name })}
                    >
                      Delete Group
                    </Button>
                  </Box>
                </AccordionDetails>
              </Accordion>
            ))}
          </Box>
        );
      })}

      {groups.length === 0 && (
        <Alert severity="info">
          No security groups configured. Add one above.
        </Alert>
      )}

      {/* Delete confirmation dialog */}
      <Dialog open={!!deleteConfirm} onClose={() => setDeleteConfirm(null)}>
        <DialogTitle>Delete Security Group</DialogTitle>
        <DialogContent>
          <DialogContentText>
            Are you sure you want to delete &quot;{deleteConfirm?.name}&quot;?
            This will also remove all associated approvers.
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteConfirm(null)}>Cancel</Button>
          <Button onClick={handleDeleteGroup} color="error" variant="contained">
            Delete
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
});
