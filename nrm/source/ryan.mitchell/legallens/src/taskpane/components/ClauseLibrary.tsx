/**
 * Clause Library — browse, search, add, edit, remove preferred clause templates
 */

import React, { useEffect, useState, useCallback } from 'react';
import {
  Spinner,
  Dropdown,
  Option,
  Card,
  Badge,
  Button,
  Tooltip,
  Input,
  Textarea,
  Dialog,
  DialogSurface,
  DialogBody,
  DialogTitle,
  DialogContent,
  DialogActions,
  MessageBar,
  MessageBarBody,
} from '@fluentui/react-components';
import {
  CopyRegular,
  CheckmarkRegular,
  ArrowLeftRegular,
  SearchRegular,
  AddRegular,
  EditRegular,
  DeleteRegular,
} from '@fluentui/react-icons';
import { useAppStore } from '../../store/store';
import { libraryService, LibraryClause, CreateClauseInput } from '../../services/libraryService';
import { ClauseCategory } from '../../models/analysis';

const categoryLabels: Record<string, string> = {
  [ClauseCategory.Definitions]: 'Definitions',
  [ClauseCategory.Scope]: 'Scope',
  [ClauseCategory.Commercial]: 'Commercial',
  [ClauseCategory.IntellectualProperty]: 'Intellectual Property',
  [ClauseCategory.Liability]: 'Liability',
  [ClauseCategory.Indemnification]: 'Indemnification',
  [ClauseCategory.Confidentiality]: 'Confidentiality',
  [ClauseCategory.DataPrivacy]: 'Data Privacy',
  [ClauseCategory.TermTermination]: 'Term & Termination',
  [ClauseCategory.DisputeResolution]: 'Dispute Resolution',
  [ClauseCategory.Boilerplate]: 'Boilerplate',
};

const tierColors: Record<string, string> = {
  preferred: '#107C10',
  acceptable: '#0078D4',
  fallback: '#CA5010',
  unacceptable: '#D13438',
};

export const ClauseLibrary: React.FC = () => {
  const { setView } = useAppStore();
  const [entries, setEntries] = useState<LibraryClause[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [editingClause, setEditingClause] = useState<LibraryClause | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<LibraryClause | null>(null);
  const [message, setMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  const loadLibrary = useCallback(async () => {
    setLoading(true);
    try {
      let data: LibraryClause[];
      if (searchQuery.trim()) {
        data = await libraryService.search(searchQuery);
        if (filter !== 'all') {
          data = data.filter((d) => d.category === filter);
        }
      } else {
        const category = filter === 'all' ? undefined : (filter as ClauseCategory);
        data = await libraryService.getAll(category);
      }
      setEntries(data);
    } catch (err) {
      console.error('Failed to load clause library', err);
    } finally {
      setLoading(false);
    }
  }, [filter, searchQuery]);

  useEffect(() => {
    loadLibrary();
  }, [loadLibrary]);

  const handleCopy = async (entry: LibraryClause) => {
    try {
      await navigator.clipboard.writeText(entry.text);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = entry.text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    setCopiedId(entry.id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    const success = await libraryService.remove(deleteTarget.id);
    if (success) {
      showMsg('Clause removed from library', 'success');
      loadLibrary();
    } else {
      showMsg('Failed to remove clause', 'error');
    }
    setDeleteTarget(null);
  };

  const handleSave = async (input: CreateClauseInput, id?: string) => {
    try {
      if (id) {
        await libraryService.update(id, input);
        showMsg('Clause updated successfully', 'success');
      } else {
        await libraryService.create(input);
        showMsg('Clause added to library', 'success');
      }
      setShowAddDialog(false);
      setEditingClause(null);
      loadLibrary();
    } catch {
      showMsg('Failed to save clause', 'error');
    }
  };

  const showMsg = (text: string, type: 'success' | 'error') => {
    setMessage({ text, type });
    setTimeout(() => setMessage(null), 3000);
  };

  return (
    <div style={{ padding: '12px', overflow: 'auto', flex: 1 }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Button appearance="subtle" icon={<ArrowLeftRegular />} size="small" onClick={() => setView('summary')} />
          <span style={{ fontWeight: 600, fontSize: '14px' }}>Clause Library</span>
          <Badge appearance="filled" color="informative" size="small">{entries.length}</Badge>
        </div>
        <Button appearance="primary" size="small" icon={<AddRegular />} onClick={() => setShowAddDialog(true)}>
          Add
        </Button>
      </div>

      {message && (
        <MessageBar intent={message.type === 'success' ? 'success' : 'error'} style={{ marginBottom: '8px' }}>
          <MessageBarBody>{message.text}</MessageBarBody>
        </MessageBar>
      )}

      {/* Search */}
      <Input
        placeholder="Search clauses..."
        contentBefore={<SearchRegular />}
        value={searchQuery}
        onChange={(_, d) => setSearchQuery(d.value)}
        style={{ width: '100%', marginBottom: '8px' }}
        size="small"
      />

      {/* Filter */}
      <Dropdown
        placeholder="Filter by category"
        value={filter === 'all' ? 'All Categories' : categoryLabels[filter] || filter}
        onOptionSelect={(_ev, data) => setFilter(data.optionValue || 'all')}
        style={{ width: '100%', marginBottom: '12px' }}
        size="small"
      >
        <Option value="all">All Categories</Option>
        {Object.entries(categoryLabels).map(([value, label]) => (
          <Option key={value} value={value}>{label}</Option>
        ))}
      </Dropdown>

      {/* List */}
      {loading ? (
        <div style={{ display: 'flex', justifyContent: 'center', padding: '24px' }}>
          <Spinner size="small" label="Loading library..." />
        </div>
      ) : entries.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '24px', color: '#605E5C', fontSize: '13px' }}>
          {searchQuery ? 'No clauses match your search.' : 'No clauses found for this category.'}
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {entries.map((entry) => (
            <Card
              key={entry.id}
              style={{
                padding: '12px',
                borderLeft: `3px solid ${tierColors[entry.positionTier] || '#605E5C'}`,
              }}
            >
              {/* Header row */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                <div style={{ display: 'flex', gap: '6px', alignItems: 'center', flexWrap: 'wrap' }}>
                  <Badge appearance="filled" color="informative" size="small">
                    {categoryLabels[entry.category] || entry.category}
                  </Badge>
                  <Badge
                    appearance="outline"
                    size="small"
                    style={{ color: tierColors[entry.positionTier] || '#605E5C', borderColor: tierColors[entry.positionTier] || '#605E5C' }}
                  >
                    {entry.positionTier}
                  </Badge>
                </div>
                <span style={{ fontSize: '11px', color: '#A19F9D', fontFamily: 'monospace' }}>{entry.id}</span>
              </div>

              {/* Title */}
              <div style={{ fontSize: '13px', fontWeight: 600, marginBottom: '4px' }}>{entry.title}</div>

              {/* Summary */}
              <div style={{ fontSize: '12px', color: '#605E5C', marginBottom: '8px', fontStyle: 'italic' }}>
                {entry.summary}
              </div>

              {/* Clause text */}
              <div style={{ fontSize: '12px', lineHeight: '1.5', color: '#323130', background: '#F3F2F1', padding: '8px', borderRadius: '4px', marginBottom: '8px' }}>
                {entry.text}
              </div>

              {/* Tags */}
              {entry.tags.length > 0 && (
                <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap', marginBottom: '8px' }}>
                  {entry.tags.map((tag) => (
                    <Badge key={tag} appearance="outline" size="small" color="subtle">{tag}</Badge>
                  ))}
                </div>
              )}

              {/* Meta & Actions */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: '10px', color: '#A19F9D' }}>
                  Used {entry.usageCount}x | Updated {entry.lastUpdated.toLocaleDateString()}
                </span>
                <div style={{ display: 'flex', gap: '2px' }}>
                  <Tooltip content={copiedId === entry.id ? 'Copied!' : 'Copy to clipboard'} relationship="label">
                    <Button
                      appearance="subtle"
                      icon={copiedId === entry.id ? <CheckmarkRegular /> : <CopyRegular />}
                      size="small"
                      onClick={() => handleCopy(entry)}
                    />
                  </Tooltip>
                  <Tooltip content="Edit clause" relationship="label">
                    <Button appearance="subtle" icon={<EditRegular />} size="small" onClick={() => setEditingClause(entry)} />
                  </Tooltip>
                  <Tooltip content="Delete clause" relationship="label">
                    <Button appearance="subtle" icon={<DeleteRegular />} size="small" onClick={() => setDeleteTarget(entry)} />
                  </Tooltip>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Add / Edit Dialog */}
      {(showAddDialog || editingClause) && (
        <ClauseFormDialog
          clause={editingClause || undefined}
          onSave={handleSave}
          onCancel={() => {
            setShowAddDialog(false);
            setEditingClause(null);
          }}
        />
      )}

      {/* Delete Confirmation */}
      {deleteTarget && (
        <Dialog open onOpenChange={() => setDeleteTarget(null)}>
          <DialogSurface>
            <DialogBody>
              <DialogTitle>Delete Clause</DialogTitle>
              <DialogContent>
                <p style={{ fontSize: '13px' }}>
                  Are you sure you want to remove <strong>{deleteTarget.title}</strong> ({deleteTarget.id}) from the library?
                </p>
              </DialogContent>
              <DialogActions>
                <Button appearance="secondary" onClick={() => setDeleteTarget(null)}>Cancel</Button>
                <Button appearance="primary" style={{ background: '#D13438' }} onClick={handleDelete}>Delete</Button>
              </DialogActions>
            </DialogBody>
          </DialogSurface>
        </Dialog>
      )}
    </div>
  );
};

/* ── Clause Form Dialog ── */

interface ClauseFormDialogProps {
  clause?: LibraryClause;
  onSave: (input: CreateClauseInput, id?: string) => void;
  onCancel: () => void;
}

const ClauseFormDialog: React.FC<ClauseFormDialogProps> = ({ clause, onSave, onCancel }) => {
  const [category, setCategory] = useState<ClauseCategory>(clause?.category || ClauseCategory.Liability);
  const [subcategory, setSubcategory] = useState(clause?.subcategory || '');
  const [positionTier, setPositionTier] = useState<'preferred' | 'acceptable' | 'fallback' | 'unacceptable'>(
    clause?.positionTier || 'preferred'
  );
  const [title, setTitle] = useState(clause?.title || '');
  const [text, setText] = useState(clause?.text || '');
  const [summary, setSummary] = useState(clause?.summary || '');
  const [tagsInput, setTagsInput] = useState(clause?.tags.join(', ') || '');

  const handleSubmit = () => {
    if (!title.trim() || !text.trim()) return;
    onSave(
      {
        category,
        subcategory,
        positionTier,
        title: title.trim(),
        text: text.trim(),
        summary: summary.trim(),
        tags: tagsInput
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean),
      },
      clause?.id
    );
  };

  return (
    <Dialog open onOpenChange={(_, d) => { if (!d.open) onCancel(); }}>
      <DialogSurface style={{ maxWidth: '480px' }}>
        <DialogBody>
          <DialogTitle>{clause ? 'Edit Clause' : 'Add New Clause'}</DialogTitle>
          <DialogContent>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginTop: '8px' }}>
              <div>
                <label style={{ fontSize: '12px', fontWeight: 500, display: 'block', marginBottom: '4px' }}>Title *</label>
                <Input value={title} onChange={(_, d) => setTitle(d.value)} style={{ width: '100%' }} placeholder="e.g., Mutual Liability Cap" />
              </div>

              <div style={{ display: 'flex', gap: '8px' }}>
                <div style={{ flex: 1 }}>
                  <label style={{ fontSize: '12px', fontWeight: 500, display: 'block', marginBottom: '4px' }}>Category</label>
                  <Dropdown
                    value={categoryLabels[category] || category}
                    onOptionSelect={(_, d) => setCategory(d.optionValue as ClauseCategory)}
                    style={{ width: '100%' }}
                    size="small"
                  >
                    {Object.entries(categoryLabels).map(([val, lbl]) => (
                      <Option key={val} value={val}>{lbl}</Option>
                    ))}
                  </Dropdown>
                </div>
                <div style={{ flex: 1 }}>
                  <label style={{ fontSize: '12px', fontWeight: 500, display: 'block', marginBottom: '4px' }}>Position Tier</label>
                  <Dropdown
                    value={positionTier}
                    onOptionSelect={(_, d) => setPositionTier(d.optionValue as 'preferred' | 'acceptable' | 'fallback' | 'unacceptable')}
                    style={{ width: '100%' }}
                    size="small"
                  >
                    <Option value="preferred">Preferred</Option>
                    <Option value="acceptable">Acceptable</Option>
                    <Option value="fallback">Fallback</Option>
                    <Option value="unacceptable">Unacceptable</Option>
                  </Dropdown>
                </div>
              </div>

              <div>
                <label style={{ fontSize: '12px', fontWeight: 500, display: 'block', marginBottom: '4px' }}>Subcategory</label>
                <Input value={subcategory} onChange={(_, d) => setSubcategory(d.value)} style={{ width: '100%' }} placeholder="e.g., cap-mutual" size="small" />
              </div>

              <div>
                <label style={{ fontSize: '12px', fontWeight: 500, display: 'block', marginBottom: '4px' }}>Clause Text *</label>
                <Textarea value={text} onChange={(_, d) => setText(d.value)} style={{ width: '100%' }} rows={4} placeholder="Enter the clause language..." resize="vertical" />
              </div>

              <div>
                <label style={{ fontSize: '12px', fontWeight: 500, display: 'block', marginBottom: '4px' }}>Summary</label>
                <Input value={summary} onChange={(_, d) => setSummary(d.value)} style={{ width: '100%' }} placeholder="Brief description of this clause" size="small" />
              </div>

              <div>
                <label style={{ fontSize: '12px', fontWeight: 500, display: 'block', marginBottom: '4px' }}>Tags (comma-separated)</label>
                <Input value={tagsInput} onChange={(_, d) => setTagsInput(d.value)} style={{ width: '100%' }} placeholder="liability, cap, mutual" size="small" />
              </div>
            </div>
          </DialogContent>
          <DialogActions>
            <Button appearance="secondary" onClick={onCancel}>Cancel</Button>
            <Button appearance="primary" onClick={handleSubmit} disabled={!title.trim() || !text.trim()}>
              {clause ? 'Update' : 'Add Clause'}
            </Button>
          </DialogActions>
        </DialogBody>
      </DialogSurface>
    </Dialog>
  );
};
