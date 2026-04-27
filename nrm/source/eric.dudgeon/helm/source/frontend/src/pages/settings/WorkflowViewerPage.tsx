import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box, Typography, Paper, List, ListItemButton, ListItemText,
  Chip, Button, Divider, Alert, CircularProgress,
  Table, TableHead, TableBody, TableRow, TableCell,
} from '@mui/material';
import Grid from '@mui/material/Grid';
import AddIcon from '@mui/icons-material/Add';
import EditIcon from '@mui/icons-material/Edit';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import RadioButtonUncheckedIcon from '@mui/icons-material/RadioButtonUnchecked';
import { getApprovalRoutes, type ApprovalRoute } from '../../api/settings';

export default function WorkflowViewerPage() {
  const navigate = useNavigate();
  const [routes, setRoutes] = useState<ApprovalRoute[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => { document.title = 'Approval Workflows — HELM'; }, []);

  useEffect(() => {
    getApprovalRoutes()
      .then((data) => {
        setRoutes(data);
        if (data.length > 0) setSelectedId(data[0].id);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  const selected = routes.find((r) => r.id === selectedId) ?? null;

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box>
      <Box sx={{ display: 'flex', alignItems: 'center', mb: 3, gap: 1 }}>
        <Button startIcon={<ArrowBackIcon />} onClick={() => navigate('/settings')}>
          Settings
        </Button>
        <Typography variant="h4" sx={{ fontWeight: 700, flex: 1 }}>
          Approval Workflows
        </Typography>
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={() => navigate('/settings/approval-routes/new')}
        >
          Add Route
        </Button>
      </Box>

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      <Grid container spacing={3}>
        {/* Route list */}
        <Grid size={{ xs: 12, md: 4 }}>
          <Paper sx={{ maxHeight: 600, overflow: 'auto' }}>
            <List disablePadding>
              {routes.map((route) => (
                <ListItemButton
                  key={route.id}
                  selected={route.id === selectedId}
                  onClick={() => setSelectedId(route.id)}
                >
                  <ListItemText
                    primary={route.name}
                    secondary={route.segment?.name ?? 'All Segments'}
                  />
                  <Chip
                    label={route.isActive ? 'Active' : 'Inactive'}
                    color={route.isActive ? 'success' : 'default'}
                    size="small"
                  />
                </ListItemButton>
              ))}
              {routes.length === 0 && (
                <Box sx={{ p: 3, textAlign: 'center' }}>
                  <Typography color="text.secondary">No approval routes configured</Typography>
                </Box>
              )}
            </List>
          </Paper>
        </Grid>

        {/* Route detail */}
        <Grid size={{ xs: 12, md: 8 }}>
          {selected ? (
            <Paper sx={{ p: 3 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                <Box sx={{ flex: 1 }}>
                  <Typography variant="h5" sx={{ fontWeight: 600 }}>
                    {selected.name}
                  </Typography>
                  {selected.description && (
                    <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                      {selected.description}
                    </Typography>
                  )}
                </Box>
                <Button
                  variant="outlined"
                  startIcon={<EditIcon />}
                  onClick={() => navigate(`/settings/approval-routes/${selected.id}/edit`)}
                >
                  Edit
                </Button>
              </Box>

              <Box sx={{ display: 'flex', gap: 2, mb: 3, flexWrap: 'wrap' }}>
                <Chip label={selected.segment?.name ?? 'All Segments'} variant="outlined" />
                <Chip
                  label={selected.isActive ? 'Active' : 'Inactive'}
                  color={selected.isActive ? 'success' : 'default'}
                />
                {selected.changeTolerance != null && (
                  <Chip label={`Tolerance: ${selected.changeTolerance}%`} variant="outlined" />
                )}
              </Box>

              <Divider sx={{ mb: 3 }} />

              {/* Steps visual */}
              <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>
                Approval Steps
              </Typography>

              {selected.steps.length > 0 ? (
                <Box sx={{ pl: 1, mb: 3 }}>
                  {selected.steps
                    .sort((a, b) => a.stepOrder - b.stepOrder)
                    .map((step, idx) => (
                      <Box key={step.id ?? idx} sx={{ display: 'flex', mb: 2 }}>
                        {/* Timeline connector */}
                        <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', mr: 2 }}>
                          {step.isRequired ? (
                            <CheckCircleIcon color="primary" />
                          ) : (
                            <RadioButtonUncheckedIcon sx={{ color: 'grey.400' }} />
                          )}
                          {idx < selected.steps.length - 1 && (
                            <Box
                              sx={{
                                width: 2,
                                flex: 1,
                                bgcolor: step.isRequired ? 'primary.main' : 'grey.300',
                                mt: 0.5,
                              }}
                            />
                          )}
                        </Box>

                        {/* Step content */}
                        <Paper
                          variant="outlined"
                          sx={{
                            p: 2, flex: 1,
                            borderColor: step.isRequired ? 'primary.main' : 'grey.300',
                            borderLeft: 3,
                          }}
                        >
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.5 }}>
                            <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
                              Step {step.stepOrder}: {step.stepName}
                            </Typography>
                            <Chip
                              label={step.approvalMode === 'all' ? 'All Must Approve' : 'Any Can Approve'}
                              size="small"
                              color={step.approvalMode === 'all' ? 'primary' : 'default'}
                              variant="outlined"
                            />
                            {!step.isRequired && (
                              <Chip label="Optional" size="small" color="default" />
                            )}
                          </Box>
                          {step.approverDescription && (
                            <Typography variant="body2" color="text.secondary">
                              {step.approverDescription}
                            </Typography>
                          )}
                        </Paper>
                      </Box>
                    ))}
                </Box>
              ) : (
                <Typography color="text.secondary" sx={{ mb: 3 }}>No steps defined</Typography>
              )}

              {/* Thresholds table */}
              {selected.thresholds.length > 0 && (
                <>
                  <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>
                    Thresholds
                  </Typography>
                  <Table size="small" aria-label="Approval thresholds">
                    <TableHead>
                      <TableRow>
                        <TableCell>Min Amount</TableCell>
                        <TableCell>Max Amount</TableCell>
                        <TableCell>Required Step</TableCell>
                        <TableCell>Description</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {selected.thresholds.map((t, idx) => (
                        <TableRow key={t.id ?? idx}>
                          <TableCell>${t.minAmount.toLocaleString()}</TableCell>
                          <TableCell>{t.maxAmount != null ? `$${t.maxAmount.toLocaleString()}` : 'No limit'}</TableCell>
                          <TableCell>Step {t.requiredStep}</TableCell>
                          <TableCell>{t.description ?? '—'}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </>
              )}
            </Paper>
          ) : (
            <Paper sx={{ p: 4, textAlign: 'center' }}>
              <Typography color="text.secondary">
                Select an approval route to view its workflow
              </Typography>
            </Paper>
          )}
        </Grid>
      </Grid>
    </Box>
  );
}
