import { useState, useEffect } from 'react';
import {
  Dialog, DialogTitle, DialogContent, DialogActions,
  TextField, Button, MenuItem, Box, Chip,
  FormControl, InputLabel, Select, type SelectChangeEvent,
  OutlinedInput,
} from '@mui/material';
import { type CatalogItem, type Category } from '../services/itemService';
import { FARM_TYPES, FARM_SIZES } from '../hooks/useFarmSelection';

interface ItemFormModalProps {
  open: boolean;
  onClose: () => void;
  onSave: (data: ItemFormData) => void;
  item: CatalogItem | null;
  categories: Category[];
}

export interface ItemFormData {
  name: string;
  description: string;
  categoryId: number;
  imageUrl: string;
  allowedFarmTypes: string;
  allowedFarmSizes: string;
}

export default function ItemFormModal({ open, onClose, onSave, item, categories }: ItemFormModalProps) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [categoryId, setCategoryId] = useState<number>(0);
  const [imageUrl, setImageUrl] = useState('');
  const [allowedFarmTypes, setAllowedFarmTypes] = useState<string[]>([]);
  const [allowedFarmSizes, setAllowedFarmSizes] = useState<string[]>([]);
  const [errors, setErrors] = useState<Partial<Record<keyof ItemFormData, string>>>({});

  useEffect(() => {
    if (open) {
      if (item) {
        setName(item.name);
        setDescription(item.description ?? '');
        setCategoryId(item.categoryId);
        setImageUrl(item.imageUrl ?? '');
        setAllowedFarmTypes(item.allowedFarmTypes ? item.allowedFarmTypes.split(',') : []);
        setAllowedFarmSizes(item.allowedFarmSizes ? item.allowedFarmSizes.split(',') : []);
      } else {
        setName('');
        setDescription('');
        setCategoryId(categories[0]?.id ?? 0);
        setImageUrl('');
        setAllowedFarmTypes([]);
        setAllowedFarmSizes([]);
      }
      setErrors({});
    }
  }, [open, item, categories]);

  const validate = (): boolean => {
    const e: typeof errors = {};
    if (!name.trim()) e.name = 'Name is required';
    if (!categoryId) e.categoryId = 'Category is required';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = () => {
    if (!validate()) return;
    onSave({
      name: name.trim(),
      description: description.trim(),
      categoryId,
      imageUrl: imageUrl.trim(),
      allowedFarmTypes: allowedFarmTypes.join(','),
      allowedFarmSizes: allowedFarmSizes.join(','),
    });
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="sm"
      fullWidth
      slotProps={{
        backdrop: { sx: { backdropFilter: 'blur(4px)' } },
      }}
    >
      <DialogTitle sx={{ fontWeight: 700 }}>
        {item ? 'Edit Item' : 'Add Item'}
      </DialogTitle>
      <DialogContent>
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 1 }}>
          <TextField
            label="Name"
            value={name}
            onChange={e => setName(e.target.value)}
            error={!!errors.name}
            helperText={errors.name}
            fullWidth
            required
          />
          <TextField
            label="Description"
            value={description}
            onChange={e => setDescription(e.target.value)}
            fullWidth
            multiline
            rows={3}
          />
          <TextField
            label="Category"
            value={categoryId}
            onChange={e => setCategoryId(Number(e.target.value))}
            error={!!errors.categoryId}
            helperText={errors.categoryId}
            select
            fullWidth
            required
          >
            {categories.map(cat => (
              <MenuItem key={cat.id} value={cat.id}>
                {cat.name}
              </MenuItem>
            ))}
          </TextField>
          <TextField
            label="Image URL"
            value={imageUrl}
            onChange={e => setImageUrl(e.target.value)}
            fullWidth
            placeholder="https://..."
          />
          <FormControl fullWidth>
            <InputLabel>Allowed Farm Types</InputLabel>
            <Select
              multiple
              value={allowedFarmTypes}
              onChange={(e: SelectChangeEvent<string[]>) => setAllowedFarmTypes(e.target.value as string[])}
              input={<OutlinedInput label="Allowed Farm Types" />}
              renderValue={(selected) => (
                <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                  {(selected as string[]).map(v => <Chip key={v} label={v} size="small" />)}
                </Box>
              )}
            >
              {FARM_TYPES.map(t => (
                <MenuItem key={t} value={t}>{t}</MenuItem>
              ))}
            </Select>
          </FormControl>
          <FormControl fullWidth>
            <InputLabel>Allowed Farm Sizes</InputLabel>
            <Select
              multiple
              value={allowedFarmSizes}
              onChange={(e: SelectChangeEvent<string[]>) => setAllowedFarmSizes(e.target.value as string[])}
              input={<OutlinedInput label="Allowed Farm Sizes" />}
              renderValue={(selected) => (
                <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                  {(selected as string[]).map(v => <Chip key={v} label={v} size="small" />)}
                </Box>
              )}
            >
              {FARM_SIZES.map(s => (
                <MenuItem key={s} value={s}>{s}</MenuItem>
              ))}
            </Select>
          </FormControl>
        </Box>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button onClick={onClose}>Cancel</Button>
        <Button variant="contained" onClick={handleSubmit}>
          {item ? 'Save Changes' : 'Create Item'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
