import { useState, useEffect, useCallback, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Box, Typography, Button, Chip, Paper, Grid, Divider, Tabs, Tab,
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow, TableFooter,
  LinearProgress, Stack, Skeleton, List, ListItem, ListItemText,
  Checkbox, ListItemIcon, TextField, IconButton, CircularProgress,
  Select, MenuItem, FormControl, InputLabel, Snackbar, Alert,
} from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import EditIcon from '@mui/icons-material/Edit';
import DeleteOutlinedIcon from '@mui/icons-material/DeleteOutlined';
import UploadFileIcon from '@mui/icons-material/UploadFile';
import DownloadIcon from '@mui/icons-material/Download';
import AddIcon from '@mui/icons-material/Add';
import SaveIcon from '@mui/icons-material/Save';
import CloseIcon from '@mui/icons-material/Close';
import {
  getInvestment, addComment, deleteComment, uploadAttachments, deleteAttachment,
  getAttachmentDownloadUrl, getCostCategories, addCostLine, updateCostLine, deleteCostLine,
  toggleChecklistItem, addChecklistItem, deleteChecklistItem,
  type InvestmentDetail, type CostCategoryOption, type CostLineFormData,
} from '../../api/investments';
import { statusColors } from '../../theme/statusColors';
import ApprovalActions from '../../components/investments/ApprovalActions';
import { useAuth } from '../../auth/AuthContext';

const fmt = (val: number | null) =>
  val != null ? `$${val.toLocaleString('en-US', { minimumFractionDigits: 0 })}` : '—';
const fmtPct = (val: number | null) => (val != null ? `${val.toFixed(1)}%` : '—');
const fmtDate = (val: string | null) => (val ? new Date(val).toLocaleDateString() : '—');

function KpiCard({ label, value, color }: { label: string; value: string; color?: string }) {
  return (
    <Paper sx={{ p: 2, textAlign: 'center' }}>
      <Typography variant="body2" color="text.secondary">{label}</Typography>
      <Typography variant="h5" sx={{ fontWeight: 700, color: color || 'text.primary', fontFamily: 'monospace' }}>
        {value}
      </Typography>
    </Paper>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <Box sx={{ display: 'flex', py: 0.75 }}>
      <Typography variant="body2" color="text.secondary" sx={{ width: 180, flexShrink: 0 }}>{label}</Typography>
      <Typography variant="body2">{value}</Typography>
    </Box>
  );
}

export default function InvestmentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { helmUser } = useAuth();
  const [inv, setInv] = useState<InvestmentDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState(0);
  const [commentText, setCommentText] = useState('');
  const [posting, setPosting] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [snackbar, setSnackbar] = useState<{ open: boolean; message: string; severity: 'success' | 'error' }>({ open: false, message: '', severity: 'success' });
  const [newChecklistLabel, setNewChecklistLabel] = useState('');

  // Cost line state
  const [costCategories, setCostCategories] = useState<CostCategoryOption[]>([]);
  const [addingCostLine, setAddingCostLine] = useState(false);
  const [editingCostLineId, setEditingCostLineId] = useState<number | null>(null);
  const [costLineForm, setCostLineForm] = useState<CostLineFormData>({ budgetedAmount: 0, actualAmount: 0 });
  const [costLineSaving, setCostLineSaving] = useState(false);

  const loadInvestment = useCallback(() => {
    if (!id) return;
    setLoading(true);
    getInvestment(parseInt(id))
      .then(setInv)
      .catch(() => setSnackbar({ open: true, message: 'Failed to load investment', severity: 'error' }))
      .finally(() => setLoading(false));
  }, [id]);

  useEffect(() => { loadInvestment(); }, [loadInvestment]);

  useEffect(() => {
    getCostCategories().then(setCostCategories).catch(() => {});
  }, []);

  useEffect(() => {
    if (inv) document.title = `${inv.title} — HELM`;
  }, [inv]);

  const resetCostLineForm = () => {
    setCostLineForm({ budgetedAmount: 0, actualAmount: 0 });
    setAddingCostLine(false);
    setEditingCostLineId(null);
  };

  const handleSaveCostLine = async () => {
    if (!inv || costLineSaving) return;
    setCostLineSaving(true);
    try {
      if (editingCostLineId != null) {
        await updateCostLine(editingCostLineId, costLineForm);
      } else {
        await addCostLine(inv.id, costLineForm);
      }
      resetCostLineForm();
      loadInvestment();
    } catch (err) {
      setSnackbar({ open: true, message: 'Failed to save cost line', severity: 'error' });
    } finally {
      setCostLineSaving(false);
    }
  };

  const handleEditCostLine = (cl: InvestmentDetail['costLines'][number]) => {
    setEditingCostLineId(cl.id);
    setAddingCostLine(false);
    setCostLineForm({
      costCategoryId: cl.costCategory ? costCategories.find(c => c.name === cl.costCategory!.name)?.id ?? null : null,
      description: cl.description || '',
      budgetedAmount: cl.budgetedAmount,
      actualAmount: cl.actualAmount,
      vendor: cl.vendor || '',
    });
  };

  const handleDeleteCostLine = async (clId: number) => {
    if (!inv) return;
    try {
      await deleteCostLine(clId);
      loadInvestment();
    } catch (err) {
      setSnackbar({ open: true, message: 'Failed to delete cost line', severity: 'error' });
    }
  };

  const handlePostComment = async () => {
    if (!inv || !commentText.trim() || posting) return;
    setPosting(true);
    try {
      await addComment(inv.id, commentText.trim());
      setCommentText('');
      loadInvestment();
    } catch (err) {
      setSnackbar({ open: true, message: 'Failed to post comment', severity: 'error' });
    } finally {
      setPosting(false);
    }
  };

  const handleDeleteComment = async (commentId: number) => {
    if (!inv) return;
    try {
      await deleteComment(inv.id, commentId);
      loadInvestment();
    } catch (err) {
      setSnackbar({ open: true, message: 'Failed to delete comment', severity: 'error' });
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!inv || !e.target.files?.length) return;
    setUploading(true);
    try {
      await uploadAttachments(inv.id, Array.from(e.target.files));
      loadInvestment();
    } catch (err) {
      setSnackbar({ open: true, message: 'Failed to upload attachments', severity: 'error' });
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleDeleteAttachment = async (attachmentId: number) => {
    if (!inv) return;
    try {
      await deleteAttachment(attachmentId);
      loadInvestment();
    } catch (err) {
      setSnackbar({ open: true, message: 'Failed to delete attachment', severity: 'error' });
    }
  };

  if (loading) return <Box sx={{ p: 3 }}><Skeleton variant="rectangular" height={400} /></Box>;
  if (!inv) return <Typography color="error" sx={{ p: 3 }}>Investment not found</Typography>;

  const sc = statusColors[inv.status] || { bg: '#F3F4F6', text: '#6B7280', label: inv.status };
  const canEdit = inv.status === 'unsubmitted' || inv.status === 'remanded';
  const utilization = inv.approvedAmount && inv.approvedAmount > 0
    ? Math.min((inv.spentAmount / inv.approvedAmount) * 100, 100) : 0;

  return (
    <Box>
      {/* Header */}
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 3 }}>
        <Button startIcon={<ArrowBackIcon />} onClick={() => navigate('/investments')} size="small">
          Back
        </Button>
        <Box sx={{ flex: 1 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
            <Typography variant="body2" sx={{ fontFamily: 'monospace', fontWeight: 600 }}>{inv.arNumber}</Typography>
            <Chip label={sc.label} size="small" sx={{ bgcolor: sc.bg, color: sc.text, fontWeight: 600 }} />
            {inv.isFlagged && <Chip label="Flagged" size="small" color="warning" />}
          </Box>
          <Typography variant="h4" sx={{ mt: 0.5 }}>{inv.title}</Typography>
        </Box>
        {canEdit && (
          <Button variant="outlined" startIcon={<EditIcon />} onClick={() => navigate(`/investments/${inv.id}/edit`)}>
            Edit
          </Button>
        )}
        <ApprovalActions
          investment={inv}
          onActionComplete={loadInvestment}
          onFeedback={(message, severity) => setSnackbar({ open: true, message, severity })}
        />
      </Box>

      {/* KPI Cards */}
      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid size={{ xs: 6, md: 3 }}><KpiCard label="Requested" value={fmt(inv.requestedAmount)} /></Grid>
        <Grid size={{ xs: 6, md: 3 }}><KpiCard label="Approved" value={fmt(inv.approvedAmount)} color="#10B981" /></Grid>
        <Grid size={{ xs: 6, md: 3 }}>
          <Paper sx={{ p: 2, textAlign: 'center' }}>
            <Typography variant="body2" color="text.secondary">Spent</Typography>
            <Typography variant="h5" sx={{ fontWeight: 700, fontFamily: 'monospace' }}>{fmt(inv.spentAmount)}</Typography>
            <LinearProgress variant="determinate" value={utilization} sx={{ mt: 1, height: 6, borderRadius: 3 }} />
            <Typography variant="caption" color="text.secondary">{utilization.toFixed(0)}% utilized</Typography>
          </Paper>
        </Grid>
        <Grid size={{ xs: 6, md: 3 }}><KpiCard label="Forecast" value={fmt(inv.forecastAmount)} color="#3B82F6" /></Grid>
      </Grid>

      {/* Two-Column Info */}
      <Paper sx={{ p: 3, mb: 3 }}>
        <Grid container spacing={4}>
          <Grid size={{ xs: 12, md: 6 }}>
            <Typography variant="h6" sx={{ mb: 1 }}>Details</Typography>
            <InfoRow label="Organization" value={inv.segment?.name || '—'} />
            <InfoRow label="Department" value={inv.department?.name || '—'} />
            <InfoRow label="Category" value={inv.category.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())} />
            <InfoRow label="Priority" value={inv.priority} />
            <InfoRow label="Fiscal Year" value={String(inv.fiscalYear)} />
            <InfoRow label="Investment Code" value={inv.investmentCode || '—'} />
            <InfoRow label="Vendor" value={inv.vendor || '—'} />
            {inv.description && (
              <Box sx={{ mt: 1 }}>
                <Typography variant="body2" color="text.secondary">Description</Typography>
                <Typography variant="body2" sx={{ mt: 0.5, whiteSpace: 'pre-wrap' }}>{inv.description}</Typography>
              </Box>
            )}
          </Grid>
          <Grid size={{ xs: 12, md: 6 }}>
            <Typography variant="h6" sx={{ mb: 1 }}>Timeline & Financials</Typography>
            <InfoRow label="Requested Start" value={fmtDate(inv.requestedStartDate)} />
            <InfoRow label="Est. Completion" value={fmtDate(inv.requestedEndDate)} />
            <InfoRow label="In Service Date" value={fmtDate(inv.inServiceDate)} />
            <InfoRow label="Planned Duration" value={inv.plannedDurationMonths ? `${inv.plannedDurationMonths} months` : '—'} />
            <InfoRow label="Actual Duration" value={inv.actualDurationMonths ? `${inv.actualDurationMonths} months` : '—'} />
            <Divider sx={{ my: 1 }} />
            <InfoRow label="ROI" value={fmtPct(inv.estimatedRoi)} />
            <InfoRow label="NPV" value={fmt(inv.npv)} />
            <InfoRow label="IRR" value={fmtPct(inv.irr)} />
            <InfoRow label="Payback" value={inv.paybackPeriodMonths ? `${inv.paybackPeriodMonths} months` : '—'} />
          </Grid>
        </Grid>

        {/* Seaboard Review Fields */}
        {(inv.departmentalReview || inv.corporateReview || inv.dailysDepartment || inv.tccbDepartment || inv.foodsEnergyLocation) && (
          <>
            <Divider sx={{ my: 2 }} />
            <Typography variant="h6" sx={{ mb: 1 }}>Seaboard Review</Typography>
            <Grid container spacing={4}>
              <Grid size={{ xs: 12, md: 6 }}>
                <InfoRow label="Dept Review" value={inv.departmentalReview || '—'} />
                <InfoRow label="Corporate Review" value={inv.corporateReview || '—'} />
              </Grid>
              <Grid size={{ xs: 12, md: 6 }}>
                <InfoRow label="Daily's Dept" value={inv.dailysDepartment || '—'} />
                <InfoRow label="TCCB Dept" value={inv.tccbDepartment || '—'} />
                <InfoRow label="Foods Energy Location" value={inv.foodsEnergyLocation || '—'} />
              </Grid>
            </Grid>
          </>
        )}

        {/* People */}
        <Divider sx={{ my: 2 }} />
        <Typography variant="h6" sx={{ mb: 1 }}>People</Typography>
        <Grid container spacing={4}>
          <Grid size={{ xs: 12, md: 6 }}>
            <InfoRow label="Requestor" value={inv.requestor ? `${inv.requestor.firstName} ${inv.requestor.lastName}` : '—'} />
            <InfoRow label="Sponsor" value={inv.sponsor ? `${inv.sponsor.firstName} ${inv.sponsor.lastName}` : '—'} />
          </Grid>
          <Grid size={{ xs: 12, md: 6 }}>
            <InfoRow label="Created By" value={inv.createdBy ? `${inv.createdBy.firstName} ${inv.createdBy.lastName}` : '—'} />
            <InfoRow label="Last Modified By" value={inv.lastModifiedBy ? `${inv.lastModifiedBy.firstName} ${inv.lastModifiedBy.lastName}` : '—'} />
          </Grid>
        </Grid>

        {/* Key Dates */}
        <Divider sx={{ my: 2 }} />
        <Grid container spacing={4}>
          <Grid size={{ xs: 12, md: 6 }}>
            <InfoRow label="Created" value={fmtDate(inv.createdAt)} />
            <InfoRow label="Submitted" value={fmtDate(inv.submittedAt)} />
          </Grid>
          <Grid size={{ xs: 12, md: 6 }}>
            <InfoRow label="Approved" value={fmtDate(inv.approvedAt)} />
            <InfoRow label="Closed" value={fmtDate(inv.closedAt)} />
          </Grid>
        </Grid>
      </Paper>

      {/* Custom Fields */}
      {inv.customFieldValues && inv.customFieldValues.length > 0 && (() => {
        const grouped = new Map<number, { sectionName: string; fields: typeof inv.customFieldValues }>();
        for (const cfv of inv.customFieldValues) {
          if (cfv.value == null) continue;
          const sectionId = cfv.field.sectionId;
          if (!grouped.has(sectionId)) {
            grouped.set(sectionId, { sectionName: `Custom Fields`, fields: [] });
          }
          grouped.get(sectionId)!.fields.push(cfv);
        }
        if (grouped.size === 0) return null;
        return (
          <Paper sx={{ p: 3, mb: 3 }}>
            {Array.from(grouped.entries()).map(([sectionId, group]) => (
              <Box key={sectionId}>
                {group.fields.map((cfv) => (
                  <InfoRow
                    key={cfv.id}
                    label={cfv.field.fieldName}
                    value={cfv.field.fieldType === 'currency' && cfv.value ? fmt(Number(cfv.value)) : cfv.value || '—'}
                  />
                ))}
              </Box>
            ))}
          </Paper>
        );
      })()}

      {/* Approval Timeline */}
      {inv.approvalRoute && (
        <Paper sx={{ p: 3, mb: 3 }}>
          <Typography variant="h6" sx={{ mb: 2 }}>Approval Progress — {inv.approvalRoute.name}</Typography>
          <Stack spacing={1}>
            {inv.approvalRoute.steps.map((step) => {
              const actions = inv.approvalActions.filter(a => a.stepOrder === step.stepOrder);
              const isComplete = actions.some(a => a.action === 'APPROVED');
              const isCurrent = step.stepOrder === inv.currentStep;
              return (
                <Box key={step.stepOrder} sx={{ display: 'flex', alignItems: 'flex-start', gap: 2 }}>
                  <Box sx={{
                    width: 28, height: 28, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center',
                    bgcolor: isComplete ? 'success.main' : isCurrent ? 'primary.main' : 'grey.300',
                    color: '#fff', fontSize: 13, fontWeight: 700, flexShrink: 0, mt: 0.25,
                  }}>
                    {step.stepOrder}
                  </Box>
                  <Box>
                    <Typography variant="body2" sx={{ fontWeight: 600 }}>{step.stepName}</Typography>
                    {actions.map(a => (
                      <Typography key={a.id} variant="caption" color="text.secondary" sx={{ display: 'block' }}>
                        {a.actor.firstName} {a.actor.lastName} — {a.action} {a.comment ? `"${a.comment}"` : ''} ({fmtDate(a.createdAt)})
                      </Typography>
                    ))}
                  </Box>
                </Box>
              );
            })}
          </Stack>
        </Paper>
      )}

      {/* Tabs: Comments, Cost Lines, Attachments, Checklist */}
      <Paper sx={{ mb: 3 }}>
        <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ borderBottom: 1, borderColor: 'divider' }}>
          <Tab label={`Comments (${inv.comments.length})`} />
          <Tab label={`Cost Lines (${inv.costLines.length})`} />
          <Tab label={`Attachments (${inv.attachments.length})`} />
          <Tab label={`Checklist (${inv.checklistItems.filter(c => c.isChecked).length}/${inv.checklistItems.length})`} />
        </Tabs>
        <Box sx={{ p: 2 }}>
          {tab === 0 && (
            <Stack spacing={1.5}>
              <Box sx={{ display: 'flex', gap: 1, alignItems: 'flex-start' }}>
                <TextField
                  multiline
                  minRows={2}
                  maxRows={6}
                  placeholder="Add a comment..."
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  fullWidth
                  size="small"
                  slotProps={{ htmlInput: { maxLength: 5000 } }}
                />
                <Button
                  variant="contained"
                  onClick={handlePostComment}
                  disabled={posting || !commentText.trim()}
                  sx={{ flexShrink: 0, mt: 0.25 }}
                >
                  Post
                </Button>
              </Box>
              {inv.comments.length === 0 ? (
                <Typography variant="body2" color="text.secondary">No comments yet</Typography>
              ) : (
                inv.comments.map(c => (
                  <Box key={c.id} sx={{ p: 1.5, bgcolor: c.isSystem ? '#F3F4F6' : 'transparent', borderRadius: 1 }}>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <Typography variant="body2" sx={{ fontWeight: 600 }}>
                        {c.isSystem ? '🔧 System' : `${c.user.firstName} ${c.user.lastName}`}
                      </Typography>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                        <Typography variant="caption" color="text.secondary">{fmtDate(c.createdAt)}</Typography>
                        {!c.isSystem && (
                          <IconButton size="small" onClick={() => handleDeleteComment(c.id)} aria-label="Delete comment" title="Delete comment">
                            <DeleteOutlinedIcon fontSize="small" />
                          </IconButton>
                        )}
                      </Box>
                    </Box>
                    <Typography variant="body2" sx={{ mt: 0.5 }}>{c.body}</Typography>
                  </Box>
                ))
              )}
            </Stack>
          )}
          {tab === 1 && (
            <>
              <Box sx={{ display: 'flex', justifyContent: 'flex-end', mb: 1 }}>
                {!addingCostLine && editingCostLineId == null && (
                  <Button
                    variant="contained"
                    size="small"
                    startIcon={<AddIcon />}
                    onClick={() => { resetCostLineForm(); setAddingCostLine(true); }}
                  >
                    Add Cost Line
                  </Button>
                )}
              </Box>
              <TableContainer>
                <Table size="small" aria-label="Cost lines">
                  <TableHead>
                    <TableRow>
                      <TableCell>Category</TableCell>
                      <TableCell>Description</TableCell>
                      <TableCell align="right">Budgeted</TableCell>
                      <TableCell align="right">Actual</TableCell>
                      <TableCell>Vendor</TableCell>
                      <TableCell align="center" sx={{ width: 80 }}>Actions</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {inv.costLines.map(cl =>
                      editingCostLineId === cl.id ? (
                        <TableRow key={cl.id}>
                          <TableCell>
                            <FormControl size="small" fullWidth>
                              <InputLabel>Category</InputLabel>
                              <Select
                                value={costLineForm.costCategoryId ?? ''}
                                label="Category"
                                onChange={e => setCostLineForm(f => ({ ...f, costCategoryId: String(e.target.value) === '' ? null : Number(e.target.value) }))}
                              >
                                <MenuItem value="">None</MenuItem>
                                {costCategories.map(c => <MenuItem key={c.id} value={c.id}>{c.name}</MenuItem>)}
                              </Select>
                            </FormControl>
                          </TableCell>
                          <TableCell>
                            <TextField size="small" fullWidth value={costLineForm.description ?? ''} onChange={e => setCostLineForm(f => ({ ...f, description: e.target.value }))} />
                          </TableCell>
                          <TableCell>
                            <TextField size="small" type="number" fullWidth value={costLineForm.budgetedAmount} onChange={e => setCostLineForm(f => ({ ...f, budgetedAmount: Number(e.target.value) }))} />
                          </TableCell>
                          <TableCell>
                            <TextField size="small" type="number" fullWidth value={costLineForm.actualAmount ?? 0} onChange={e => setCostLineForm(f => ({ ...f, actualAmount: Number(e.target.value) }))} />
                          </TableCell>
                          <TableCell>
                            <TextField size="small" fullWidth value={costLineForm.vendor ?? ''} onChange={e => setCostLineForm(f => ({ ...f, vendor: e.target.value }))} />
                          </TableCell>
                          <TableCell align="center">
                            <IconButton size="small" onClick={handleSaveCostLine} disabled={costLineSaving} aria-label="Save" title="Save">
                              {costLineSaving ? <CircularProgress size={16} /> : <SaveIcon fontSize="small" />}
                            </IconButton>
                            <IconButton size="small" onClick={resetCostLineForm} aria-label="Cancel" title="Cancel">
                              <CloseIcon fontSize="small" />
                            </IconButton>
                          </TableCell>
                        </TableRow>
                      ) : (
                        <TableRow key={cl.id}>
                          <TableCell>{cl.costCategory?.name || '—'}</TableCell>
                          <TableCell>{cl.description || '—'}</TableCell>
                          <TableCell align="right" sx={{ fontFamily: 'monospace' }}>{fmt(cl.budgetedAmount)}</TableCell>
                          <TableCell align="right" sx={{ fontFamily: 'monospace' }}>{fmt(cl.actualAmount)}</TableCell>
                          <TableCell>{cl.vendor || '—'}</TableCell>
                          <TableCell align="center">
                            <IconButton size="small" onClick={() => handleEditCostLine(cl)} aria-label="Edit" title="Edit">
                              <EditIcon fontSize="small" />
                            </IconButton>
                            <IconButton size="small" onClick={() => handleDeleteCostLine(cl.id)} aria-label="Delete" title="Delete">
                              <DeleteOutlinedIcon fontSize="small" />
                            </IconButton>
                          </TableCell>
                        </TableRow>
                      )
                    )}
                    {addingCostLine && (
                      <TableRow>
                        <TableCell>
                          <FormControl size="small" fullWidth>
                            <InputLabel>Category</InputLabel>
                            <Select
                              value={costLineForm.costCategoryId ?? ''}
                              label="Category"
                              onChange={e => setCostLineForm(f => ({ ...f, costCategoryId: String(e.target.value) === '' ? null : Number(e.target.value) }))}
                            >
                              <MenuItem value="">None</MenuItem>
                              {costCategories.map(c => <MenuItem key={c.id} value={c.id}>{c.name}</MenuItem>)}
                            </Select>
                          </FormControl>
                        </TableCell>
                        <TableCell>
                          <TextField size="small" fullWidth placeholder="Description" value={costLineForm.description ?? ''} onChange={e => setCostLineForm(f => ({ ...f, description: e.target.value }))} />
                        </TableCell>
                        <TableCell>
                          <TextField size="small" type="number" fullWidth value={costLineForm.budgetedAmount} onChange={e => setCostLineForm(f => ({ ...f, budgetedAmount: Number(e.target.value) }))} />
                        </TableCell>
                        <TableCell>
                          <TextField size="small" type="number" fullWidth value={costLineForm.actualAmount ?? 0} onChange={e => setCostLineForm(f => ({ ...f, actualAmount: Number(e.target.value) }))} />
                        </TableCell>
                        <TableCell>
                          <TextField size="small" fullWidth placeholder="Vendor" value={costLineForm.vendor ?? ''} onChange={e => setCostLineForm(f => ({ ...f, vendor: e.target.value }))} />
                        </TableCell>
                        <TableCell align="center">
                          <IconButton size="small" onClick={handleSaveCostLine} disabled={costLineSaving} aria-label="Save" title="Save">
                            {costLineSaving ? <CircularProgress size={16} /> : <SaveIcon fontSize="small" />}
                          </IconButton>
                          <IconButton size="small" onClick={resetCostLineForm} aria-label="Cancel" title="Cancel">
                            <CloseIcon fontSize="small" />
                          </IconButton>
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                  {inv.costLines.length > 0 && (
                    <TableFooter>
                      <TableRow>
                        <TableCell colSpan={2} sx={{ fontWeight: 700 }}>Totals</TableCell>
                        <TableCell align="right" sx={{ fontWeight: 700, fontFamily: 'monospace' }}>
                          {fmt(inv.costLines.reduce((sum, cl) => sum + cl.budgetedAmount, 0))}
                        </TableCell>
                        <TableCell align="right" sx={{ fontWeight: 700, fontFamily: 'monospace' }}>
                          {fmt(inv.costLines.reduce((sum, cl) => sum + cl.actualAmount, 0))}
                        </TableCell>
                        <TableCell colSpan={2} />
                      </TableRow>
                    </TableFooter>
                  )}
                </Table>
              </TableContainer>
            </>
          )}
          {tab === 2 && (
            <Stack spacing={1}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleFileUpload}
                  multiple
                  accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.csv,.txt,.png,.jpg,.jpeg,.gif,.zip"
                  style={{ display: 'none' }}
                />
                <Button
                  variant="contained"
                  size="small"
                  startIcon={uploading ? <CircularProgress size={16} color="inherit" /> : <UploadFileIcon />}
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploading}
                >
                  {uploading ? 'Uploading…' : 'Upload Files'}
                </Button>
              </Box>
              {inv.attachments.length === 0 ? (
                <Typography variant="body2" color="text.secondary">No attachments</Typography>
              ) : (
                inv.attachments.map(a => (
                  <Box key={a.id} sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', p: 1, borderBottom: '1px solid', borderColor: 'divider' }}>
                    <Box>
                      <Typography variant="body2" sx={{ fontWeight: 500 }}>{a.originalFilename}</Typography>
                      <Typography variant="caption" color="text.secondary">
                        {a.attachmentType?.name || 'General'} · {(a.fileSize / 1024).toFixed(0)} KB · {a.uploadedBy.firstName} {a.uploadedBy.lastName}
                      </Typography>
                    </Box>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                      <Typography variant="caption" color="text.secondary">{fmtDate(a.createdAt)}</Typography>
                      <IconButton size="small" component="a" href={getAttachmentDownloadUrl(a.id)} aria-label="Download" title="Download">
                        <DownloadIcon fontSize="small" />
                      </IconButton>
                      <IconButton size="small" onClick={() => handleDeleteAttachment(a.id)} aria-label="Delete attachment" title="Delete attachment">
                        <DeleteOutlinedIcon fontSize="small" />
                      </IconButton>
                    </Box>
                  </Box>
                ))
              )}
            </Stack>
          )}
          {tab === 3 && (
            <List dense>
              {inv.checklistItems.map(item => (
                <ListItem
                  key={item.id}
                  secondaryAction={
                    helmUser?.isAdmin ? (
                      <IconButton
                        edge="end"
                        size="small"
                        aria-label="Delete checklist item"
                        onClick={async () => {
                          try {
                            await deleteChecklistItem(inv.id, item.id);
                            loadInvestment();
                          } catch {
                            setSnackbar({ open: true, message: 'Failed to delete item', severity: 'error' });
                          }
                        }}
                      >
                        <CloseIcon fontSize="small" />
                      </IconButton>
                    ) : undefined
                  }
                >
                  <ListItemIcon>
                    <Checkbox
                      checked={item.isChecked}
                      size="small"
                      onChange={async () => {
                        try {
                          await toggleChecklistItem(inv.id, item.id);
                          loadInvestment();
                        } catch {
                          setSnackbar({ open: true, message: 'Failed to toggle item', severity: 'error' });
                        }
                      }}
                    />
                  </ListItemIcon>
                  <ListItemText
                    primary={item.label}
                    secondary={item.isChecked && item.checkedBy ? `${item.checkedBy.firstName} ${item.checkedBy.lastName} — ${fmtDate(item.checkedAt)}` : undefined}
                  />
                </ListItem>
              ))}
              <ListItem>
                <TextField
                  size="small"
                  placeholder="Add checklist item…"
                  value={newChecklistLabel}
                  onChange={e => setNewChecklistLabel(e.target.value)}
                  slotProps={{ htmlInput: { maxLength: 200 } }}
                  sx={{ flex: 1, mr: 1 }}
                />
                <Button
                  size="small"
                  variant="outlined"
                  startIcon={<AddIcon />}
                  disabled={!newChecklistLabel.trim()}
                  onClick={async () => {
                    try {
                      await addChecklistItem(inv.id, newChecklistLabel.trim());
                      setNewChecklistLabel('');
                      loadInvestment();
                    } catch {
                      setSnackbar({ open: true, message: 'Failed to add item', severity: 'error' });
                    }
                  }}
                >
                  Save
                </Button>
              </ListItem>
            </List>
          )}
        </Box>
      </Paper>

      <Snackbar
        open={snackbar.open}
        autoHideDuration={4000}
        onClose={() => setSnackbar(s => ({ ...s, open: false }))}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert
          onClose={() => setSnackbar(s => ({ ...s, open: false }))}
          severity={snackbar.severity}
          variant="filled"
          sx={{ width: '100%' }}
        >
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Box>
  );
}
