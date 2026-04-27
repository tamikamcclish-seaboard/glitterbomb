import { useState, useEffect, useCallback } from 'react';
import {
  Box, Typography, Button, Paper, IconButton, TextField, Select, MenuItem,
  FormControlLabel, Switch, Dialog, DialogTitle, DialogContent, DialogActions,
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
  Accordion, AccordionSummary, AccordionDetails, Chip, Snackbar, Alert,
  CircularProgress,
} from '@mui/material';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import AddIcon from '@mui/icons-material/Add';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import { useNavigate } from 'react-router-dom';
import type { CustomField, CustomFieldSection } from '../../api/customFields';
import {
  getCustomFieldSections, createSection, updateSection, deleteSection,
  createField, updateField, deleteField,
} from '../../api/customFields';

const FIELD_TYPES = ['text', 'number', 'date', 'currency', 'select', 'multiselect', 'textarea'] as const;

const EMPTY_FIELD: Omit<CustomField, 'id' | 'sectionId'> = {
  fieldName: '',
  sequence: 0,
  description: null,
  isRequired: false,
  requiredForApproval: false,
  allowMultiple: false,
  useAsFilter: false,
  showInEmails: false,
  fieldType: 'text',
};

export default function CustomFieldsPage() {
  const navigate = useNavigate();
  const [sections, setSections] = useState<CustomFieldSection[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => { document.title = 'Custom Fields — HELM'; }, []);

  // Section dialog
  const [sectionDialogOpen, setSectionDialogOpen] = useState(false);
  const [editingSectionId, setEditingSectionId] = useState<number | null>(null);
  const [sectionName, setSectionName] = useState('');
  const [sectionSortOrder, setSectionSortOrder] = useState(0);

  // Field dialog
  const [fieldDialogOpen, setFieldDialogOpen] = useState(false);
  const [fieldSectionId, setFieldSectionId] = useState<number | null>(null);
  const [editingFieldId, setEditingFieldId] = useState<number | null>(null);
  const [fieldForm, setFieldForm] = useState(EMPTY_FIELD);

  // Delete confirmation
  const [deleteDialog, setDeleteDialog] = useState<{ type: 'section' | 'field'; id: number; name: string } | null>(null);

  // Snackbar
  const [snackbar, setSnackbar] = useState<{ message: string; severity: 'success' | 'error' } | null>(null);

  const loadSections = useCallback(async () => {
    try {
      const data = await getCustomFieldSections();
      setSections(data);
    } catch (err) {
      setSnackbar({ message: err instanceof Error ? err.message : 'Failed to load sections', severity: 'error' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadSections(); }, [loadSections]);

  // ─── Section handlers ───

  function openAddSection() {
    setEditingSectionId(null);
    setSectionName('');
    setSectionSortOrder(sections.length);
    setSectionDialogOpen(true);
  }

  function openEditSection(section: CustomFieldSection) {
    setEditingSectionId(section.id);
    setSectionName(section.name);
    setSectionSortOrder(section.sortOrder);
    setSectionDialogOpen(true);
  }

  async function handleSaveSection() {
    try {
      if (editingSectionId) {
        await updateSection(editingSectionId, { name: sectionName, sortOrder: sectionSortOrder });
      } else {
        await createSection({ name: sectionName, sortOrder: sectionSortOrder });
      }
      setSectionDialogOpen(false);
      setSnackbar({ message: `Section ${editingSectionId ? 'updated' : 'created'}`, severity: 'success' });
      await loadSections();
    } catch (err) {
      setSnackbar({ message: err instanceof Error ? err.message : 'Failed to save section', severity: 'error' });
    }
  }

  async function handleToggleSection(section: CustomFieldSection) {
    try {
      await updateSection(section.id, { isActive: !section.isActive });
      await loadSections();
    } catch (err) {
      setSnackbar({ message: err instanceof Error ? err.message : 'Failed to update section', severity: 'error' });
    }
  }

  async function handleDeleteSection(id: number) {
    try {
      await deleteSection(id);
      setDeleteDialog(null);
      setSnackbar({ message: 'Section deleted', severity: 'success' });
      await loadSections();
    } catch (err) {
      setDeleteDialog(null);
      setSnackbar({ message: err instanceof Error ? err.message : 'Failed to delete section', severity: 'error' });
    }
  }

  // ─── Field handlers ───

  function openAddField(sectionId: number) {
    setFieldSectionId(sectionId);
    setEditingFieldId(null);
    setFieldForm({ ...EMPTY_FIELD });
    setFieldDialogOpen(true);
  }

  function openEditField(field: CustomField) {
    setFieldSectionId(field.sectionId);
    setEditingFieldId(field.id);
    setFieldForm({
      fieldName: field.fieldName,
      sequence: field.sequence,
      description: field.description,
      isRequired: field.isRequired,
      requiredForApproval: field.requiredForApproval,
      allowMultiple: field.allowMultiple,
      useAsFilter: field.useAsFilter,
      showInEmails: field.showInEmails,
      fieldType: field.fieldType,
    });
    setFieldDialogOpen(true);
  }

  async function handleSaveField() {
    if (!fieldSectionId) return;
    try {
      if (editingFieldId) {
        await updateField(editingFieldId, { ...fieldForm } as Partial<CustomField>);
      } else {
        await createField(fieldSectionId, { ...fieldForm, fieldName: fieldForm.fieldName } as Partial<CustomField> & { fieldName: string });
      }
      setFieldDialogOpen(false);
      setSnackbar({ message: `Field ${editingFieldId ? 'updated' : 'created'}`, severity: 'success' });
      await loadSections();
    } catch (err) {
      setSnackbar({ message: err instanceof Error ? err.message : 'Failed to save field', severity: 'error' });
    }
  }

  async function handleDeleteField(id: number) {
    try {
      await deleteField(id);
      setDeleteDialog(null);
      setSnackbar({ message: 'Field deleted', severity: 'success' });
      await loadSections();
    } catch (err) {
      setDeleteDialog(null);
      setSnackbar({ message: err instanceof Error ? err.message : 'Failed to delete field', severity: 'error' });
    }
  }

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box>
      <Box sx={{ display: 'flex', alignItems: 'center', mb: 3, gap: 2 }}>
        <IconButton onClick={() => navigate('/settings')} aria-label="Back to settings">
          <ArrowBackIcon />
        </IconButton>
        <Typography variant="h4" sx={{ fontWeight: 700, flexGrow: 1 }}>
          Custom Fields
        </Typography>
        <Button variant="contained" startIcon={<AddIcon />} onClick={openAddSection}>
          Add Section
        </Button>
      </Box>

      {sections.length === 0 && (
        <Paper sx={{ p: 4, textAlign: 'center' }}>
          <Typography color="text.secondary">No custom field sections yet. Click "Add Section" to get started.</Typography>
        </Paper>
      )}

      {sections.map((section) => (
        <Accordion key={section.id} defaultExpanded>
          <AccordionSummary expandIcon={<ExpandMoreIcon />}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, width: '100%', mr: 2 }}>
              <Typography variant="h6" sx={{ fontWeight: 600, flexGrow: 1 }}>
                {section.name}
              </Typography>
              <Chip label={section.isActive ? 'Active' : 'Inactive'} color={section.isActive ? 'success' : 'default'} size="small" />
              <Chip label={`Order: ${section.sortOrder}`} variant="outlined" size="small" />
              <IconButton size="small" aria-label="Toggle section active" onClick={(e) => { e.stopPropagation(); handleToggleSection(section); }}>
                <Switch checked={section.isActive} size="small" />
              </IconButton>
              <IconButton size="small" aria-label="Edit section" onClick={(e) => { e.stopPropagation(); openEditSection(section); }}>
                <EditIcon fontSize="small" />
              </IconButton>
              <IconButton size="small" aria-label="Delete section" onClick={(e) => { e.stopPropagation(); setDeleteDialog({ type: 'section', id: section.id, name: section.name }); }}>
                <DeleteIcon fontSize="small" />
              </IconButton>
            </Box>
          </AccordionSummary>
          <AccordionDetails>
            <Box sx={{ mb: 1, display: 'flex', justifyContent: 'flex-end' }}>
              <Button size="small" startIcon={<AddIcon />} onClick={() => openAddField(section.id)}>
                Add Field
              </Button>
            </Box>
            {section.fields.length === 0 ? (
              <Typography color="text.secondary" sx={{ py: 2, textAlign: 'center' }}>
                No fields in this section.
              </Typography>
            ) : (
              <TableContainer component={Paper} variant="outlined">
                <Table size="small" aria-label="Custom fields">
                  <TableHead>
                    <TableRow>
                      <TableCell>Field Name</TableCell>
                      <TableCell>Type</TableCell>
                      <TableCell>Sequence</TableCell>
                      <TableCell>Required</TableCell>
                      <TableCell>Req. for Approval</TableCell>
                      <TableCell align="right">Actions</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {section.fields.map((field) => (
                      <TableRow key={field.id}>
                        <TableCell>{field.fieldName}</TableCell>
                        <TableCell><Chip label={field.fieldType} size="small" variant="outlined" /></TableCell>
                        <TableCell>{field.sequence}</TableCell>
                        <TableCell>{field.isRequired ? 'Yes' : 'No'}</TableCell>
                        <TableCell>{field.requiredForApproval ? 'Yes' : 'No'}</TableCell>
                        <TableCell align="right">
                          <IconButton size="small" aria-label="Edit field" onClick={() => openEditField(field)}>
                            <EditIcon fontSize="small" />
                          </IconButton>
                          <IconButton size="small" aria-label="Delete field" onClick={() => setDeleteDialog({ type: 'field', id: field.id, name: field.fieldName })}>
                            <DeleteIcon fontSize="small" />
                          </IconButton>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            )}
          </AccordionDetails>
        </Accordion>
      ))}

      {/* Section Dialog */}
      <Dialog open={sectionDialogOpen} onClose={() => setSectionDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>{editingSectionId ? 'Edit Section' : 'Add Section'}</DialogTitle>
        <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 2 }}>
          <TextField
            label="Section Name"
            value={sectionName}
            onChange={(e) => setSectionName(e.target.value)}
            fullWidth
            required
            slotProps={{ htmlInput: { maxLength: 200 } }}
          />
          <TextField
            label="Sort Order"
            type="number"
            value={sectionSortOrder}
            onChange={(e) => setSectionSortOrder(parseInt(e.target.value) || 0)}
            fullWidth
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setSectionDialogOpen(false)}>Cancel</Button>
          <Button variant="contained" onClick={handleSaveSection} disabled={!sectionName.trim()}>
            {editingSectionId ? 'Update' : 'Create'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Field Dialog */}
      <Dialog open={fieldDialogOpen} onClose={() => setFieldDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>{editingFieldId ? 'Edit Field' : 'Add Field'}</DialogTitle>
        <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 2 }}>
          <TextField
            label="Field Name"
            value={fieldForm.fieldName}
            onChange={(e) => setFieldForm({ ...fieldForm, fieldName: e.target.value })}
            fullWidth
            required
            slotProps={{ htmlInput: { maxLength: 200 } }}
          />
          <Select
            value={fieldForm.fieldType}
            onChange={(e) => setFieldForm({ ...fieldForm, fieldType: e.target.value })}
            fullWidth
          >
            {FIELD_TYPES.map((t) => (
              <MenuItem key={t} value={t}>{t}</MenuItem>
            ))}
          </Select>
          <TextField
            label="Sequence"
            type="number"
            value={fieldForm.sequence}
            onChange={(e) => setFieldForm({ ...fieldForm, sequence: parseInt(e.target.value) || 0 })}
            fullWidth
          />
          <TextField
            label="Description"
            value={fieldForm.description ?? ''}
            onChange={(e) => setFieldForm({ ...fieldForm, description: e.target.value || null })}
            fullWidth
            multiline
            rows={2}
          />
          <FormControlLabel
            control={<Switch checked={fieldForm.isRequired} onChange={(e) => setFieldForm({ ...fieldForm, isRequired: e.target.checked })} />}
            label="Required"
          />
          <FormControlLabel
            control={<Switch checked={fieldForm.requiredForApproval} onChange={(e) => setFieldForm({ ...fieldForm, requiredForApproval: e.target.checked })} />}
            label="Required for Approval"
          />
          <FormControlLabel
            control={<Switch checked={fieldForm.allowMultiple} onChange={(e) => setFieldForm({ ...fieldForm, allowMultiple: e.target.checked })} />}
            label="Allow Multiple Values"
          />
          <FormControlLabel
            control={<Switch checked={fieldForm.useAsFilter} onChange={(e) => setFieldForm({ ...fieldForm, useAsFilter: e.target.checked })} />}
            label="Use as Filter"
          />
          <FormControlLabel
            control={<Switch checked={fieldForm.showInEmails} onChange={(e) => setFieldForm({ ...fieldForm, showInEmails: e.target.checked })} />}
            label="Show in Emails"
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setFieldDialogOpen(false)}>Cancel</Button>
          <Button variant="contained" onClick={handleSaveField} disabled={!fieldForm.fieldName.trim()}>
            {editingFieldId ? 'Update' : 'Create'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Delete Confirmation */}
      <Dialog open={!!deleteDialog} onClose={() => setDeleteDialog(null)}>
        <DialogTitle>Confirm Delete</DialogTitle>
        <DialogContent>
          <Typography>
            Are you sure you want to delete {deleteDialog?.type} "{deleteDialog?.name}"?
            {deleteDialog?.type === 'field' && ' All associated values will also be deleted.'}
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteDialog(null)}>Cancel</Button>
          <Button
            color="error"
            variant="contained"
            onClick={() => {
              if (!deleteDialog) return;
              if (deleteDialog.type === 'section') handleDeleteSection(deleteDialog.id);
              else handleDeleteField(deleteDialog.id);
            }}
          >
            Delete
          </Button>
        </DialogActions>
      </Dialog>

      {/* Snackbar */}
      <Snackbar open={!!snackbar} autoHideDuration={4000} onClose={() => setSnackbar(null)} anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}>
        <Alert onClose={() => setSnackbar(null)} severity={snackbar?.severity} variant="filled">
          {snackbar?.message}
        </Alert>
      </Snackbar>
    </Box>
  );
}
