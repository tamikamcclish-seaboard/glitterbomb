// src/screens/ExportScreen.tsx

import { useLocation } from 'react-router-dom';
import {
  Box, Typography, Grid, Alert, Chip,
} from '@mui/material';
import { usePrecision } from '../context/PrecisionContext';
import ExportCard from '../components/ExportCard';
import { exportToExcel, exportToWord, exportToPdf } from '../services/exportService';
import { useToast } from '../components/Toast';
import { precisionLabel, KG_TO_LBS } from '../utils/conversionEngine';
import type { OrderLine } from '../types';

export default function ExportScreen() {
  const location = useLocation();
  const { precision } = usePrecision();
  const { showToast } = useToast();
  const lines: OrderLine[] = location.state?.lines ?? [];

  const handle = async (fn: () => Promise<void>, label: string) => {
    try {
      await fn();
      showToast(`${label} export generated successfully!`, 'success');
    } catch {
      showToast('Export failed. Please try again.', 'error');
    }
  };

  return (
    <Box>
      <Box sx={{ mb: 4 }}>
        <Typography variant="caption" color="text.secondary">Home / Export</Typography>
        <Typography variant="h4" fontWeight={900}>Export Order Document</Typography>
        <Typography color="text.secondary">Download the order in your preferred format. All values use the active precision.</Typography>
      </Box>

      <Alert
        severity="info"
        icon={false}
        sx={{ mb: 3, display: 'flex', alignItems: 'center', gap: 1 }}
      >
        Active precision:{' '}
        <Chip label={precisionLabel(precision)} color="primary" size="small" sx={{ ml: 0.5, mr: 0.5 }} />
        All exported numeric values match on-screen values exactly.
        Conversion factor: 1 kg = {KG_TO_LBS} lbs
      </Alert>

      {lines.length === 0 && (
        <Alert severity="warning" sx={{ mb: 2 }}>
          No order data available. Please create and complete an order first.
        </Alert>
      )}

      <Grid container spacing={3}>
        <Grid item xs={12} sm={4}>
          <ExportCard
            icon="🟢"
            title="Excel Spreadsheet"
            description="Full order data in columns — Item#, Description, Qty, KG & LBS columns side by side."
            extension=".xlsx"
            buttonLabel="Download Excel"
            buttonColor="success"
            onDownload={() => handle(() => exportToExcel(lines, precision), 'Excel')}
          />
        </Grid>
        <Grid item xs={12} sm={4}>
          <ExportCard
            icon="🔵"
            title="Word Document"
            description="Formatted order document suitable for printing and sharing — shows KG and LBS values."
            extension=".docx"
            buttonLabel="Download Word"
            buttonColor="primary"
            onDownload={() => handle(() => exportToWord(lines, precision), 'Word')}
          />
        </Grid>
        <Grid item xs={12} sm={4}>
          <ExportCard
            icon="🟠"
            title="PDF Document"
            description="Print-ready PDF for records or customer distribution. Both kg and lbs columns included."
            extension=".pdf"
            buttonLabel="Download PDF"
            buttonColor="error"
            onDownload={() => handle(() => exportToPdf(lines, precision), 'PDF')}
          />
        </Grid>
      </Grid>
    </Box>
  );
}
