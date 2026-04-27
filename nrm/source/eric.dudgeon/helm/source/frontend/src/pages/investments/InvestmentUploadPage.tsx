import { useState, useCallback, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box,
  Typography,
  Button,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Chip,
  Alert,
  CircularProgress,
  Stack,
} from '@mui/material';
import CloudUploadIcon from '@mui/icons-material/CloudUpload';
import DownloadIcon from '@mui/icons-material/Download';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';

interface RowResult {
  row: number;
  title: string;
  status: 'created' | 'error';
  arNumber?: string;
  errors?: string[];
}

interface UploadResult {
  total: number;
  created: number;
  failed: number;
  results: RowResult[];
}

export default function InvestmentUploadPage() {
  const navigate = useNavigate();
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [result, setResult] = useState<UploadResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);

  useEffect(() => { document.title = 'Upload Investments — HELM'; }, []);

  const handleFile = useCallback((f: File) => {
    const ext = f.name.split('.').pop()?.toLowerCase();
    if (!['xlsx', 'xls'].includes(ext ?? '')) {
      setError('Please upload an Excel file (.xlsx or .xls)');
      return;
    }
    setFile(f);
    setError(null);
    setResult(null);
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setDragOver(false);
      if (e.dataTransfer.files.length > 0) handleFile(e.dataTransfer.files[0]);
    },
    [handleFile],
  );

  const handleUpload = async () => {
    if (!file) return;
    setUploading(true);
    setError(null);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await fetch('/api/investments/upload', {
        method: 'POST',
        body: formData,
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => null);
        throw new Error(errData?.error || `Upload failed (${res.status})`);
      }
      const data: UploadResult = await res.json();
      setResult(data);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  return (
    <Box>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 3 }}>
        <Button
          startIcon={<ArrowBackIcon />}
          onClick={() => navigate('/investments')}
          size="small"
        >
          Back
        </Button>
        <Typography variant="h4">Bulk Upload Investments</Typography>
      </Box>

      <Stack spacing={3} sx={{ maxWidth: 900 }}>
        {/* Step 1 — Template Download */}
        <Paper sx={{ p: 3 }}>
          <Typography variant="h6" sx={{ mb: 1 }}>
            Step 1 — Download Template
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            Download the Excel template, fill in your investment data, then
            upload it below.
          </Typography>
          <Button
            variant="outlined"
            startIcon={<DownloadIcon />}
            component="a"
            href="/api/investments/upload/template"
            download
          >
            Download Template
          </Button>
        </Paper>

        {/* Step 2 — Upload Area */}
        <Paper sx={{ p: 3 }}>
          <Typography variant="h6" sx={{ mb: 1 }}>
            Step 2 — Upload File
          </Typography>
          <Box
            onDrop={handleDrop}
            onDragOver={(e) => {
              e.preventDefault();
              setDragOver(true);
            }}
            onDragLeave={() => setDragOver(false)}
            sx={{
              border: '2px dashed',
              borderColor: dragOver ? 'primary.main' : 'divider',
              borderRadius: 2,
              p: 4,
              textAlign: 'center',
              bgcolor: dragOver ? 'action.hover' : 'transparent',
              cursor: 'pointer',
              transition: 'all 0.2s',
            }}
            onClick={() => {
              const input = document.createElement('input');
              input.type = 'file';
              input.accept = '.xlsx,.xls';
              input.onchange = (e) => {
                const f = (e.target as HTMLInputElement).files?.[0];
                if (f) handleFile(f);
              };
              input.click();
            }}
          >
            <CloudUploadIcon
              sx={{ fontSize: 48, color: 'text.secondary', mb: 1 }}
            />
            <Typography variant="body1" sx={{ fontWeight: 500 }}>
              {file ? file.name : 'Drop an Excel file here or click to browse'}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              .xlsx or .xls — max 500 rows, 10 MB
            </Typography>
          </Box>

          {file && !result && (
            <Box sx={{ mt: 2, display: 'flex', gap: 2 }}>
              <Button
                variant="contained"
                onClick={handleUpload}
                disabled={uploading}
                startIcon={
                  uploading ? (
                    <CircularProgress size={16} />
                  ) : (
                    <CloudUploadIcon />
                  )
                }
              >
                {uploading ? 'Uploading...' : 'Upload & Process'}
              </Button>
              <Button
                variant="text"
                onClick={() => {
                  setFile(null);
                  setResult(null);
                }}
              >
                Clear
              </Button>
            </Box>
          )}
        </Paper>

        {error && <Alert severity="error">{error}</Alert>}

        {/* Results */}
        {result && (
          <Paper sx={{ p: 3 }}>
            <Typography variant="h6" sx={{ mb: 2 }}>
              Results
            </Typography>
            <Stack direction="row" spacing={2} sx={{ mb: 2 }}>
              <Chip label={`${result.total} Total`} />
              <Chip label={`${result.created} Created`} color="success" />
              {result.failed > 0 && (
                <Chip label={`${result.failed} Failed`} color="error" />
              )}
            </Stack>
            <TableContainer>
              <Table size="small" aria-label="Upload results">
                <TableHead>
                  <TableRow>
                    <TableCell>Row</TableCell>
                    <TableCell>Title</TableCell>
                    <TableCell>Status</TableCell>
                    <TableCell>AR#</TableCell>
                    <TableCell>Errors</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {result.results.map((r) => (
                    <TableRow key={r.row}>
                      <TableCell>{r.row}</TableCell>
                      <TableCell>{r.title}</TableCell>
                      <TableCell>
                        <Chip
                          label={r.status}
                          size="small"
                          color={
                            r.status === 'created' ? 'success' : 'error'
                          }
                        />
                      </TableCell>
                      <TableCell sx={{ fontFamily: 'monospace' }}>
                        {r.arNumber ?? '—'}
                      </TableCell>
                      <TableCell>
                        {r.errors?.map((e, i) => (
                          <Typography
                            key={i}
                            variant="caption"
                            color="error"
                            sx={{ display: 'block' }}
                          >
                            {e}
                          </Typography>
                        ))}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          </Paper>
        )}
      </Stack>
    </Box>
  );
}
