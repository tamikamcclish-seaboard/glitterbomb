import { useRef, useState } from 'react';
import Button from '@mui/material/Button';
import ListItemIcon from '@mui/material/ListItemIcon';
import ListItemText from '@mui/material/ListItemText';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import CircularProgress from '@mui/material/CircularProgress';
import FileDownloadIcon from '@mui/icons-material/FileDownload';
import DescriptionIcon from '@mui/icons-material/Description';
import TableChartIcon from '@mui/icons-material/TableChart';
import PictureAsPdfIcon from '@mui/icons-material/PictureAsPdf';
import type { ExportFormat } from '../../types';

interface ExportDropdownProps {
  onExport: (format: ExportFormat) => void;
  disabled?: boolean;
  loading?: boolean;
}

const exportOptions: { format: ExportFormat; label: string; icon: React.ReactNode }[] = [
  { format: 'csv', label: 'Export as CSV', icon: <DescriptionIcon fontSize="small" /> },
  { format: 'xlsx', label: 'Export as Excel', icon: <TableChartIcon fontSize="small" /> },
  { format: 'pdf', label: 'Export as PDF', icon: <PictureAsPdfIcon fontSize="small" /> },
];

export function ExportDropdown({ onExport, disabled = false, loading = false }: ExportDropdownProps) {
  const [anchorEl, setAnchorEl] = useState<HTMLButtonElement | null>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const open = Boolean(anchorEl);

  const handleOpen = () => setAnchorEl(buttonRef.current);
  const handleClose = () => setAnchorEl(null);

  const handleExport = (format: ExportFormat) => {
    handleClose();
    onExport(format);
  };

  return (
    <>
      <Button
        ref={buttonRef}
        variant="outlined"
        color="primary"
        onClick={handleOpen}
        disabled={disabled || loading}
        startIcon={loading ? <CircularProgress size={16} /> : <FileDownloadIcon />}
        aria-haspopup="true"
        aria-expanded={open}
        aria-label="Export data"
      >
        Export
      </Button>
      <Menu
        anchorEl={anchorEl}
        open={open}
        onClose={handleClose}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
      >
        {exportOptions.map(({ format, label, icon }) => (
          <MenuItem key={format} onClick={() => handleExport(format)}>
            <ListItemIcon>{icon}</ListItemIcon>
            <ListItemText>{label}</ListItemText>
          </MenuItem>
        ))}
      </Menu>
    </>
  );
}
