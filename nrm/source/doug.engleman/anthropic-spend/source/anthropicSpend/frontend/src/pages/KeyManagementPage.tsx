import { useEffect, useState } from 'react';
import { useSpendStore } from '../store/spendStore';
import { useGroupStore } from '../store/groupStore';
import { useUiStore } from '../store/uiStore';
import { InlineGroupDropdown } from '../components/InlineGroupDropdown';
import { ConfirmationModal } from '../components/ConfirmationModal';

export function KeyManagementPage() {
  const { keySummaries, fetchSpend, updateKeyGroup } = useSpendStore();
  const { groups, fetchGroups, createGroup, renameGroup, deleteGroup, assignKey } = useGroupStore();
  const { dateRange, timezone } = useUiStore();
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; name: string } | null>(null);
  const [newGroupName, setNewGroupName] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');

  useEffect(() => {
    fetchSpend(dateRange.start, dateRange.end, timezone);
    fetchGroups();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleAssign = async (keyId: string, groupId: string | null) => {
    await assignKey(keyId, groupId);
    const group = groups.find(g => g.id === groupId) ?? null;
    updateKeyGroup(keyId, groupId, group?.name ?? null);
  };

  const handleAddGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newGroupName.trim()) return;
    await createGroup(newGroupName.trim());
    setNewGroupName('');
  };

  const handleRename = async (id: string) => {
    if (!editName.trim()) { setEditingId(null); return; }
    await renameGroup(id, editName.trim());
    setEditingId(null);
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    await deleteGroup(deleteTarget.id);
    setDeleteTarget(null);
  };

  return (
    <div className="space-y-6">
      <h2 className="text-lg font-semibold text-heading">Key Management</h2>

      {/* Keys table */}
      <div className="bg-white rounded-xl border border-stroke shadow-sm overflow-hidden">
        <div className="px-5 py-3 border-b border-stroke bg-header-bg">
          <h3 className="text-sm font-semibold text-heading">API Keys</h3>
        </div>
        <div className="divide-y divide-stroke">
          {keySummaries.map(k => (
            <div key={k.id} className="px-5 py-3 flex items-center gap-4">
              <div className="flex-1 min-w-0">
                <p className="text-sm font-mono text-body-text truncate">{k.id.slice(-20)}</p>
                {k.displayName && <p className="text-xs text-body-text/50">{k.displayName}</p>}
              </div>
              <div className="text-sm font-semibold text-body-text w-20 text-right">
                ${k.spendUsd.toFixed(4)}
              </div>
              <InlineGroupDropdown keyId={k.id} currentGroupId={k.groupId} groups={groups} onChange={handleAssign} />
            </div>
          ))}
          {!keySummaries.length && (
            <div className="px-5 py-6 text-sm text-body-text/40 text-center">
              No keys loaded â€” validate an API key first
            </div>
          )}
        </div>
      </div>

      {/* Groups management */}
      <div className="bg-white rounded-xl border border-stroke shadow-sm overflow-hidden">
        <div className="px-5 py-3 border-b border-stroke bg-header-bg">
          <h3 className="text-sm font-semibold text-heading">Groups</h3>
        </div>
        <div className="divide-y divide-stroke">
          {groups.map(g => (
            <div key={g.id} className="px-5 py-3 flex items-center gap-3">
              {editingId === g.id ? (
                <input
                  autoFocus
                  value={editName}
                  onChange={e => setEditName(e.target.value)}
                  onBlur={() => handleRename(g.id)}
                  onKeyDown={e => {
                    if (e.key === 'Enter') handleRename(g.id);
                    if (e.key === 'Escape') setEditingId(null);
                  }}
                  className="flex-1 border-b border-primary text-sm focus:outline-none"
                />
              ) : (
                <span className="flex-1 text-sm text-body-text">{g.name}</span>
              )}
              <button
                onClick={() => { setEditingId(g.id); setEditName(g.name); }}
                className="text-body-text/40 hover:text-primary"
                aria-label={`Rename group ${g.name}`}
              >
                <span className="material-icons text-sm">edit</span>
              </button>
              <button
                onClick={() => setDeleteTarget({ id: g.id, name: g.name })}
                className="text-body-text/40 hover:text-red-600"
                aria-label={`Delete group ${g.name}`}
              >
                <span className="material-icons text-sm">delete</span>
              </button>
            </div>
          ))}
        </div>
        <form onSubmit={handleAddGroup} className="px-5 py-3 border-t border-stroke flex gap-2">
          <input
            value={newGroupName}
            onChange={e => setNewGroupName(e.target.value)}
            placeholder="New group nameâ€¦"
            className="flex-1 border border-stroke rounded px-3 py-1.5 text-sm focus:border-primary focus:outline-none"
          />
          <button type="submit" disabled={!newGroupName.trim()}
            className="px-3 py-1.5 bg-primary text-white rounded text-sm disabled:opacity-50">
            Add
          </button>
        </form>
      </div>

      {deleteTarget && (
        <ConfirmationModal
          title="Delete Group"
          message={`Delete "${deleteTarget.name}"? All keys in this group will become Ungrouped.`}
          onConfirm={confirmDelete}
          onCancel={() => setDeleteTarget(null)}
        />
      )}
    </div>
  );
}

