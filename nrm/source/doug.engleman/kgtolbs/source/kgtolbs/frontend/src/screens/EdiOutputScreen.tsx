// src/screens/EdiOutputScreen.tsx
// Displays formatted EDI 855 and EDI 810 X12 output. Both LB and KG per line.

import { useLocation, useNavigate } from 'react-router-dom';
import {
  Box, Typography, Card, CardContent, Button, Alert, Chip,
} from '@mui/material';
import CableIcon from '@mui/icons-material/Cable';
import RequestQuoteIcon from '@mui/icons-material/RequestQuote';
import DownloadIcon from '@mui/icons-material/Download';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import { usePrecision } from '../context/PrecisionContext';
import EdiPanel from '../components/EdiPanel';
import { generateEdi855, generateEdi810 } from '../services/ediService';
import { logEdiGeneration } from '../services/auditService';
import { useToast } from '../components/Toast';
import { precisionLabel } from '../utils/conversionEngine';
import type { OrderLine } from '../types';

export default function EdiOutputScreen() {
  const location = useLocation();
  const navigate = useNavigate();
  const { precision } = usePrecision();
  const { showToast } = useToast();
  const lines: OrderLine[] = location.state?.lines ?? [];
  const orderId: string | undefined = location.state?.orderId;

  const segs855 = lines.length > 0 ? generateEdi855(lines, precision) : [];
  const segs810 = lines.length > 0 ? generateEdi810(lines, precision) : [];

  const download = (segments: string[], type: '855' | '810') => {
    try {
      const content = segments.join('\n');
      const blob = new Blob([content], { type: 'text/plain' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `EDI_${type}_NPI_${new Date().toISOString().slice(0, 10)}.edi`;
      a.click();
      URL.revokeObjectURL(url);
      logEdiGeneration(type, precision, true);
      showToast(`EDI ${type} file downloaded — ready for transmission.`, 'success');
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      logEdiGeneration(type, precision, false, msg);
      showToast(`EDI ${type} generation failed.`, 'error');
    }
  };

  return (
    <Box>
      <Box sx={{ mb: 4 }}>
        <Typography variant="caption" color="text.secondary">Home / EDI Output</Typography>
        <Typography variant="h4" fontWeight={900}>EDI Output</Typography>
        <Typography color="text.secondary">
          Transmission-ready X12 EDI files — EDI 855 Order Acknowledgement and EDI 810 Invoice.
          Both KG and LBS included per SPEC F17.
        </Typography>
      </Box>

      {orderId && (
        <Box sx={{ mb: 2 }}>
          <Button variant="outlined" startIcon={<ArrowBackIcon />} onClick={() => navigate(`/review/${orderId}`)}>
            Back to {orderId}
          </Button>
        </Box>
      )}

      <Alert severity="info" sx={{ mb: 3 }}>
        Weight appears in <strong>LBS</strong> (internal unit) and <strong>KG</strong> (customer unit) using MEA segments
        with respective unit-of-measure qualifiers (LB / KG).
        Active precision: <Chip label={precisionLabel(precision)} size="small" color="primary" sx={{ ml: 0.5 }} />
      </Alert>

      {lines.length === 0 && (
        <Alert severity="warning" sx={{ mb: 2 }}>
          No order data. Please create and complete an order first.
        </Alert>
      )}

      {/* EDI 855 */}
      <Card sx={{ mb: 3 }}>
        <CardContent>
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2, flexWrap: 'wrap', gap: 1 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <CableIcon color="primary" />
              <Typography variant="h6" fontWeight={700}>EDI 855 — Purchase Order Acknowledgement</Typography>
            </Box>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <Chip label={precisionLabel(precision)} size="small" color="primary" variant="outlined" />
              <Button
                size="small"
                variant="outlined"
                startIcon={<DownloadIcon />}
                onClick={() => download(segs855, '855')}
                disabled={segs855.length === 0}
              >
                Download 855
              </Button>
            </Box>
          </Box>
          <EdiPanel segments={segs855} />
        </CardContent>
      </Card>

      {/* EDI 810 */}
      <Card>
        <CardContent>
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2, flexWrap: 'wrap', gap: 1 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <RequestQuoteIcon sx={{ color: '#F0682E' }} />
              <Typography variant="h6" fontWeight={700}>EDI 810 — Invoice</Typography>
            </Box>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <Chip label={precisionLabel(precision)} size="small" color="warning" variant="outlined" />
              <Button
                size="small"
                variant="outlined"
                startIcon={<DownloadIcon />}
                onClick={() => download(segs810, '810')}
                disabled={segs810.length === 0}
              >
                Download 810
              </Button>
            </Box>
          </Box>
          <EdiPanel segments={segs810} />
        </CardContent>
      </Card>
    </Box>
  );
}
