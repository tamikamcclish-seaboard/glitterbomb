import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box, Typography, Paper, Tabs, Tab, Button,
  Table, TableHead, TableBody, TableRow, TableCell,
  TextField, IconButton, Alert, CircularProgress,
  Dialog, DialogTitle, DialogContent, DialogContentText, DialogActions,
} from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import SaveIcon from '@mui/icons-material/Save';
import CancelIcon from '@mui/icons-material/Cancel';
import { getLookups, createLookup, updateLookup, deleteLookup } from '../../api/settings';

interface LookupItem {
  id: number;
  name: string;
  description?: string;
  minAmount?: number;
  maxAmount?: number;
  isActive?: boolean;
}

const TABLES = [
  { key: 'costCategories', label: 'Cost Categories', hasAmounts: false },
  { key: 'attachmentTypes', label: 'Attachment Types', hasAmounts: false },
  { key: 'investmentSizes', label: 'Investment Sizes', hasAmounts: true },
  { key: 'investmentRationales', label: 'Investment Rationales', hasAmounts: false },
] as const;

export default function LookupsPage() {
  const navigate = useNavigate();
  const [tabIdx, setTabIdx] = useState(0);
  const table = TABLES[tabIdx];

  const [items, setItems] = useState<LookupItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => { document.title = 'Lookup Tables — HELM'; }, []);

  // Inline editing
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editValues, setEditValues] = useState<Record<string, string>>({});

  // Inline add
  const [adding, setAdding] = useState(false);
  const [addValues, setAddValues] = useState<Record<string, string>>({});

  // Delete confirmation
  const [deleteTarget, setDeleteTarget] = useState<LookupItem | null>(null);

  const fetchItems = useCallback(() => {
    setLoading(true);
    setError(null);
    getLookups(table.key)
      .then((data) => setItems(data as LookupItem[]))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [table.key]);

  useEffect(() => {
    setEditingId(null);
    setAdding(false);
    fetchItems();
  }, [fetchItems]);

  const startEdit = (item: LookupItem) => {
    setEditingId(item.id);
    setEditValues({
      name: item.name,
      description: item.description ?? '',
      ...(table.hasAmounts
        ? { minAmount: String(item.minAmount ?? ''), maxAmount: String(item.maxAmount ?? '') }
        : {}),
    });
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditValues({});
  };

  const saveEdit = async () => {
    if (!editingId || !editValues.name?.trim()) return;
    try {
      const data: Record<string, unknown> = {
        name: editValues.name.trim(),
        description: editValues.description?.trim() || undefined,
      };
      if (table.hasAmounts) {
        data.minAmount = editValues.minAmount ? Number(editValues.minAmount) : undefined;
        data.maxAmount = editValues.maxAmount ? Number(editValues.maxAmount) : undefined;
      }
      await updateLookup(table.key, editingId, data);
      cancelEdit();
      fetchItems();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Update failed');
    }
  };

  const startAdd = () => {
    setAdding(true);
    setAddValues({ name: '', description: '', ...(table.hasAmounts ? { minAmount: '', maxAmount: '' } : {}) });
  };

  const cancelAdd = () => {
    setAdding(false);
    setAddValues({});
  };

  const saveAdd = async () => {
    if (!addValues.name?.trim()) return;
    try {
      const data: Record<string, unknown> = {
        name: addValues.name.trim(),
        description: addValues.description?.trim() || undefined,
      };
      if (table.hasAmounts) {
        data.minAmount = addValues.minAmount ? Number(addValues.minAmount) : undefined;
        data.maxAmount = addValues.maxAmount ? Number(addValues.maxAmount) : undefined;
      }
      await createLookup(table.key, data);
      cancelAdd();
      fetchItems();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Create failed');
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteLookup(table.key, deleteTarget.id);
      setDeleteTarget(null);
      fetchItems();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Delete failed');
      setDeleteTarget(null);
    }
  };

  return (
    <Box>
      <Box sx={{ display: 'flex', alignItems: 'center', mb: 3, gap: 1 }}>
        <Button startIcon={<ArrowBackIcon />} onClick={() => navigate('/settings')}>
          Settings
        </Button>
        <Typography variant="h4" sx={{ fontWeight: 700, flex: 1 }}>
          Lookup Tables
        </Typography>
      </Box>

      {error && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError(null)}>{error}</Alert>}

      <Paper>
        <Tabs
          value={tabIdx}
          onChange={(_, v) => setTabIdx(v)}
          sx={{ borderBottom: 1, borderColor: 'divider' }}
        >
          {TABLES.map((t) => (
            <Tab key={t.key} label={t.label} />
          ))}
        </Tabs>

        <Box sx={{ p: 2 }}>
          {loading ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
              <CircularProgress />
            </Box>
          ) : (
            <>
              <Table size="small" aria-label="Lookup table entries">
                <TableHead>
                  <TableRow>
                    <TableCell>Name</TableCell>
                    <TableCell>Description</TableCell>
                    {table.hasAmounts && <TableCell>Min Amount</TableCell>}
                    {table.hasAmounts && <TableCell>Max Amount</TableCell>}
                    <TableCell align="right" sx={{ width: 100 }}>Actions</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {items.map((item) =>
                    editingId === item.id ? (
                      <TableRow key={item.id}>
                        <TableCell>
                          <TextField
                            size="small"
                            value={editValues.name}
                            onChange={(e) => setEditValues((v) => ({ ...v, name: e.target.value }))}
                            required
                          />
                        </TableCell>
                        <TableCell>
                          <TextField
                            size="small"
                            value={editValues.description}
                            onChange={(e) => setEditValues((v) => ({ ...v, description: e.target.value }))}
                          />
                        </TableCell>
                        {table.hasAmounts && (
                          <TableCell>
                            <TextField
                              size="small"
                              type="number"
                              value={editValues.minAmount}
                              onChange={(e) => setEditValues((v) => ({ ...v, minAmount: e.target.value }))}
                              sx={{ width: 120 }}
                            />
                          </TableCell>
                        )}
                        {table.hasAmounts && (
                          <TableCell>
                            <TextField
                              size="small"
                              type="number"
                              value={editValues.maxAmount}
                              onChange={(e) => setEditValues((v) => ({ ...v, maxAmount: e.target.value }))}
                              sx={{ width: 120 }}
                            />
                          </TableCell>
                        )}
                        <TableCell align="right">
                          <IconButton size="small" color="primary" aria-label="Save" onClick={saveEdit}><SaveIcon fontSize="small" /></IconButton>
                          <IconButton size="small" aria-label="Cancel" onClick={cancelEdit}><CancelIcon fontSize="small" /></IconButton>
                        </TableCell>
                      </TableRow>
                    ) : (
                      <TableRow key={item.id}>
                        <TableCell>{item.name}</TableCell>
                        <TableCell>{item.description ?? '—'}</TableCell>
                        {table.hasAmounts && <TableCell>{item.minAmount != null ? `$${item.minAmount.toLocaleString()}` : '—'}</TableCell>}
                        {table.hasAmounts && <TableCell>{item.maxAmount != null ? `$${item.maxAmount.toLocaleString()}` : '—'}</TableCell>}
                        <TableCell align="right">
                          <IconButton size="small" aria-label="Edit" onClick={() => startEdit(item)}><EditIcon fontSize="small" /></IconButton>
                          <IconButton size="small" color="error" aria-label="Delete" onClick={() => setDeleteTarget(item)}><DeleteIcon fontSize="small" /></IconButton>
                        </TableCell>
                      </TableRow>
                    ),
                  )}

                  {/* Inline add row */}
                  {adding && (
                    <TableRow>
                      <TableCell>
                        <TextField
                          size="small"
                          placeholder="Name"
                          value={addValues.name}
                          onChange={(e) => setAddValues((v) => ({ ...v, name: e.target.value }))}
                          required
                          autoFocus
                        />
                      </TableCell>
                      <TableCell>
                        <TextField
                          size="small"
                          placeholder="Description"
                          value={addValues.description}
                          onChange={(e) => setAddValues((v) => ({ ...v, description: e.target.value }))}
                        />
                      </TableCell>
                      {table.hasAmounts && (
                        <TableCell>
                          <TextField
                            size="small"
                            type="number"
                            placeholder="Min"
                            value={addValues.minAmount}
                            onChange={(e) => setAddValues((v) => ({ ...v, minAmount: e.target.value }))}
                            sx={{ width: 120 }}
                          />
                        </TableCell>
                      )}
                      {table.hasAmounts && (
                        <TableCell>
                          <TextField
                            size="small"
                            type="number"
                            placeholder="Max"
                            value={addValues.maxAmount}
                            onChange={(e) => setAddValues((v) => ({ ...v, maxAmount: e.target.value }))}
                            sx={{ width: 120 }}
                          />
                        </TableCell>
                      )}
                      <TableCell align="right">
                        <IconButton size="small" color="primary" aria-label="Save" onClick={saveAdd}><SaveIcon fontSize="small" /></IconButton>
                        <IconButton size="small" aria-label="Cancel" onClick={cancelAdd}><CancelIcon fontSize="small" /></IconButton>
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>

              {!adding && (
                <Box sx={{ mt: 2 }}>
                  <Button size="small" onClick={startAdd}>+ Add {table.label.replace(/s$/, '')}</Button>
                </Box>
              )}
            </>
          )}
        </Box>
      </Paper>

      {/* Delete confirmation dialog */}
      <Dialog open={deleteTarget !== null} onClose={() => setDeleteTarget(null)}>
        <DialogTitle>Confirm Delete</DialogTitle>
        <DialogContent>
          <DialogContentText>
            Are you sure you want to delete &quot;{deleteTarget?.name}&quot;? This action cannot be undone.
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteTarget(null)}>Cancel</Button>
          <Button color="error" onClick={confirmDelete}>Delete</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
