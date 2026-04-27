import { MenuItem, TextField, Box } from '@mui/material';
import { useFarmSelection, FARM_TYPES, FARM_SIZES } from '../hooks/useFarmSelection';

export default function FarmSelector() {
  const { farmType, farmSize, setFarmType, setFarmSize } = useFarmSelection();

  const selectSx = {
    '& .MuiInputBase-root': {
      color: 'white',
      fontSize: 13,
      height: 36,
    },
    '& .MuiOutlinedInput-notchedOutline': {
      borderColor: 'rgba(255,255,255,0.3)',
    },
    '&:hover .MuiOutlinedInput-notchedOutline': {
      borderColor: 'rgba(255,255,255,0.5)',
    },
    '& .MuiSvgIcon-root': { color: 'rgba(255,255,255,0.7)' },
    '& .MuiInputLabel-root': { color: 'rgba(255,255,255,0.7)', fontSize: 12 },
    '& .MuiInputLabel-root.Mui-focused': { color: 'white' },
    minWidth: 110,
  };

  return (
    <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
      <TextField
        select
        label="Farm Type"
        value={farmType}
        onChange={e => setFarmType(e.target.value as typeof farmType)}
        size="small"
        sx={selectSx}
      >
        {FARM_TYPES.map(t => (
          <MenuItem key={t} value={t}>{t}</MenuItem>
        ))}
      </TextField>
      <TextField
        select
        label="Farm Size"
        value={farmSize}
        onChange={e => setFarmSize(e.target.value as typeof farmSize)}
        size="small"
        sx={selectSx}
      >
        {FARM_SIZES.map(s => (
          <MenuItem key={s} value={s}>{s}</MenuItem>
        ))}
      </TextField>
    </Box>
  );
}
