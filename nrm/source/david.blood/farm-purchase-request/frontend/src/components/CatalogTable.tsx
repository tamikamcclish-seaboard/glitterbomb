import { useState, useEffect, useCallback } from 'react';
import {
  Table, TableHead, TableBody, TableRow, TableCell,
  IconButton, Chip, Tooltip, Box, Typography, Button,
  Paper, TableContainer,
} from '@mui/material';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import ToggleOnOutlinedIcon from '@mui/icons-material/ToggleOnOutlined';
import ToggleOffOutlinedIcon from '@mui/icons-material/ToggleOffOutlined';
import AddIcon from '@mui/icons-material/Add';
import StatusChip from './StatusChip';
import { getAdminItems, toggleItemActive, type CatalogItem } from '../services/itemService';
import { useToast } from '../hooks/useToast';

interface CatalogTableProps {
  onEdit: (item: CatalogItem) => void;
  onAdd: () => void;
  refreshKey: number;
}

export default function CatalogTable({ onEdit, onAdd, refreshKey }: CatalogTableProps) {
  const [items, setItems] = useState<CatalogItem[]>([]);
  const [loading, setLoading] = useState(true);
  const { showToast } = useToast();

  const loadItems = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getAdminItems();
      setItems(data);
    } catch {
      showToast('Failed to load items', undefined, 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => { loadItems(); }, [loadItems, refreshKey]);

  const handleToggle = async (item: CatalogItem) => {
    const newActive = !item.isActive;
    try {
      await toggleItemActive(item.id, newActive);
      setItems(prev =>
        prev.map(i => i.id === item.id ? { ...i, isActive: newActive } : i)
      );
      showToast(
        newActive ? 'Item Activated' : 'Item Deactivated',
        `${item.name} is now ${newActive ? 'active' : 'inactive'}.`,
      );
    } catch {
      showToast('Failed to update item', undefined, 'error');
    }
  };

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
        <Typography variant="h5" sx={{ fontWeight: 700 }}>
          Catalog Management
        </Typography>
        <Button variant="contained" startIcon={<AddIcon />} onClick={onAdd}>
          Add Item
        </Button>
      </Box>

      <TableContainer component={Paper} sx={{ borderRadius: 2 }}>
        <Table>
          <TableHead>
            <TableRow sx={{ backgroundColor: '#f5f5f5' }}>
              <TableCell sx={{ fontWeight: 600 }}>Name</TableCell>
              <TableCell sx={{ fontWeight: 600 }}>Category</TableCell>
              <TableCell sx={{ fontWeight: 600 }}>Farm Types</TableCell>
              <TableCell sx={{ fontWeight: 600 }}>Farm Sizes</TableCell>
              <TableCell sx={{ fontWeight: 600 }}>Status</TableCell>
              <TableCell sx={{ fontWeight: 600 }} align="right">Actions</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={6} align="center" sx={{ py: 4 }}>
                  <Typography color="text.secondary">Loading items…</Typography>
                </TableCell>
              </TableRow>
            ) : items.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} align="center" sx={{ py: 4 }}>
                  <Typography color="text.secondary">No catalog items found.</Typography>
                </TableCell>
              </TableRow>
            ) : (
              items.map(item => (
                <TableRow key={item.id} hover>
                  <TableCell>
                    <Typography sx={{ fontWeight: 500 }}>{item.name}</Typography>
                  </TableCell>
                  <TableCell>
                    <Chip label={item.categoryName} size="small" variant="outlined" />
                  </TableCell>
                  <TableCell>
                    {item.allowedFarmTypes ? (
                      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                        {item.allowedFarmTypes.split(',').map(t => (
                          <Chip key={t} label={t.trim()} size="small" color="primary" variant="outlined" />
                        ))}
                      </Box>
                    ) : (
                      <Typography variant="body2" color="text.secondary">All</Typography>
                    )}
                  </TableCell>
                  <TableCell>
                    {item.allowedFarmSizes ? (
                      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                        {item.allowedFarmSizes.split(',').map(s => (
                          <Chip key={s} label={s.trim()} size="small" color="secondary" variant="outlined" />
                        ))}
                      </Box>
                    ) : (
                      <Typography variant="body2" color="text.secondary">All</Typography>
                    )}
                  </TableCell>
                  <TableCell>
                    <StatusChip status={item.isActive ? 'active' : 'inactive'} />
                  </TableCell>
                  <TableCell align="right">
                    <Tooltip title="Edit">
                      <IconButton size="small" onClick={() => onEdit(item)}>
                        <EditOutlinedIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                    <Tooltip title={item.isActive ? 'Deactivate' : 'Activate'}>
                      <IconButton size="small" onClick={() => handleToggle(item)} color={item.isActive ? 'warning' : 'success'}>
                        {item.isActive ? <ToggleOffOutlinedIcon fontSize="small" /> : <ToggleOnOutlinedIcon fontSize="small" />}
                      </IconButton>
                    </Tooltip>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </TableContainer>
    </Box>
  );
}
