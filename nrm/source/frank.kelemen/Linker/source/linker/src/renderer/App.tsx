import { useEffect, useState, useCallback } from 'react';
import { useTreeStore } from './store/tree-store';
import { findNodeById, countChildren } from './store/tree-utils';
import { GradientHeader } from './components/GradientHeader';
import { SplitLayout } from './components/SplitLayout';
import { TreePanel } from './components/TreePanel';
import { DetailPanel } from './components/DetailPanel';
import { ContextMenu, type ContextMenuAction } from './components/ContextMenu';
import { DeleteConfirmDialog } from './components/DeleteConfirmDialog';
import { ImportDialog } from './components/ImportDialog';
import { ToastProvider, useToast } from './components/ui/Toast';
import { SidebarNav } from './components/SidebarNav';
import { PinnedSection } from './components/PinnedSection';
import { RecentList } from './components/RecentList';
import { TagsPanel } from './components/TagsPanel';
import { TrashPanel } from './components/TrashPanel';
import { TimelineView } from './components/TimelineView';
import { TemplatesPanel } from './components/TemplatesPanel';
import { Breadcrumb } from './components/Breadcrumb';
import { SchemaEditor } from './components/SchemaEditor';
import { ConnectorTypeEditor } from './components/ConnectorTypeEditor';
import { AppAttributeEditor } from './components/AppAttributeEditor';
import type { LinkerData, TreeNode } from '../shared/types';
import './styles/global.css';

function AppContent() {
  const loadTree = useTreeStore((s) => s.loadTree);
  const replaceTree = useTreeStore((s) => s.replaceTree);
  const mergeTree = useTreeStore((s) => s.mergeTree);
  const addGroup = useTreeStore((s) => s.addGroup);
  const addLink = useTreeStore((s) => s.addLink);
  const deleteNode = useTreeStore((s) => s.deleteNode);
  const updateNode = useTreeStore((s) => s.updateNode);
  const softDelete = useTreeStore((s) => s.softDelete);
  const togglePin = useTreeStore((s) => s.togglePin);
  const duplicateNode = useTreeStore((s) => s.duplicateNode);
  const sortChildren = useTreeStore((s) => s.sortChildren);
  const setSearchQuery = useTreeStore((s) => s.setSearchQuery);
  const setSelectedId = useTreeStore((s) => s.setSelectedId);
  const setDarkMode = useTreeStore((s) => s.setDarkMode);
  const setViewMode = useTreeStore((s) => s.setViewMode);
  const tree = useTreeStore((s) => s.tree);
  const loaded = useTreeStore((s) => s.loaded);
  const darkMode = useTreeStore((s) => s.darkMode);
  const viewMode = useTreeStore((s) => s.viewMode);
  const selectedId = useTreeStore((s) => s.selectedId);
  const { show: showToast } = useToast();

  // Context menu state
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number; nodeId: string } | null>(null);

  // Delete dialog state
  const [deleteTarget, setDeleteTarget] = useState<TreeNode | null>(null);

  // Import dialog state
  const [importData, setImportData] = useState<LinkerData | null>(null);

  // Inline rename state
  const [renamingId, setRenamingId] = useState<string | null>(null);

  // Load data on mount
  useEffect(() => {
    window.linkerAPI.loadData().then(loadTree);
    const unsubscribe = window.linkerAPI.onDataChanged(() => {
      window.linkerAPI.loadData().then(loadTree);
    });
    return unsubscribe;
  }, [loadTree]);

  // Apply dark mode class
  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
  }, [darkMode]);

  // Keyboard shortcuts
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      const ctrl = e.ctrlKey || e.metaKey;
      // Don't intercept when user is typing in an input/textarea/contenteditable
      const active = document.activeElement;
      const isInput = active instanceof HTMLInputElement || active instanceof HTMLTextAreaElement
        || (active as HTMLElement)?.isContentEditable;

      if (ctrl && e.key === 'f') {
        e.preventDefault();
        const searchInput = document.querySelector<HTMLInputElement>('[aria-label="Search links"]');
        searchInput?.focus();
      }
      if (ctrl && e.key === 'n' && !e.shiftKey) {
        e.preventDefault();
        const now = new Date().toISOString();
        addLink(null, { id: crypto.randomUUID(), type: 'link', name: 'New Link', linkType: 'web', url: '', createdAt: now, updatedAt: now });
      }
      if (ctrl && e.shiftKey && e.key === 'N') {
        e.preventDefault();
        const now = new Date().toISOString();
        addLink(null, { id: crypto.randomUUID(), type: 'wiki', name: 'New Page', content: '', createdAt: now, updatedAt: now });
      }
      if (ctrl && e.key === 'e') {
        e.preventDefault();
        // Toggle edit mode is handled by WikiPage internally
      }
      if (ctrl && e.key === 'd') {
        e.preventDefault();
        setDarkMode(!useTreeStore.getState().darkMode);
      }
      if (e.key === 'F2' && !isInput && selectedId) {
        e.preventDefault();
        setRenamingId(selectedId);
      }
      if (e.key === 'Delete' && !isInput && selectedId) {
        e.preventDefault();
        const node = findNodeById(tree, selectedId);
        if (node) setDeleteTarget(node);
      }
      if (e.key === 'Escape') {
        setContextMenu(null);
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [addLink, setDarkMode, selectedId, tree]);

  // Context menu handler
  const handleContextMenu = useCallback((e: React.MouseEvent, nodeId: string) => {
    e.preventDefault();
    setContextMenu({ x: e.clientX, y: e.clientY, nodeId });
  }, []);

  // Import
  const handleImport = useCallback(async () => {
    const data = await window.linkerAPI.importData();
    if (data) setImportData(data);
  }, []);

  // Export
  const handleExport = useCallback(async () => {
    const data: LinkerData = {
      version: useTreeStore.getState().dataVersion,
      lastModified: new Date().toISOString(),
      tree: useTreeStore.getState().tree,
    };
    const success = await window.linkerAPI.exportData(data);
    if (success) showToast('Export complete', 'success');
  }, [showToast]);

  // Import confirm
  const handleImportConfirm = useCallback(
    (mode: 'replace' | 'merge') => {
      if (!importData) return;
      if (mode === 'replace') {
        replaceTree(importData);
      } else {
        mergeTree(importData);
      }
      setImportData(null);
      showToast(`Import complete (${mode})`, 'success');
    },
    [importData, replaceTree, mergeTree, showToast],
  );

  // Build context menu actions
  const contextMenuActions = useCallback((): ContextMenuAction[] => {
    if (!contextMenu) return [];
    const node = findNodeById(tree, contextMenu.nodeId);
    if (!node) return [];

    const actions: ContextMenuAction[] = [
      {
        label: 'New Group',
        icon: '➕',
        onClick: () => {
          const now = new Date().toISOString();
          addGroup(node.type === 'group' || node.type === 'application' || node.type === 'sub_application' ? node.id : null, {
            id: crypto.randomUUID(),
            type: 'group',
            name: 'New Group',
            expanded: true,
            children: [],
            createdAt: now,
            updatedAt: now,
          });
        },
      },
      {
        label: 'New Wiki Page',
        icon: '📝',
        onClick: () => {
          const now = new Date().toISOString();
          addLink(node.type === 'group' || node.type === 'application' || node.type === 'sub_application' ? node.id : null, {
            id: crypto.randomUUID(),
            type: 'wiki',
            name: 'New Page',
            content: '',
            createdAt: now,
            updatedAt: now,
          });
        },
      },
      {
        label: 'New Brain Map',
        icon: '🧠',
        onClick: () => {
          const now = new Date().toISOString();
          const diagramId = crypto.randomUUID();
          addLink(node.type === 'group' || node.type === 'application' || node.type === 'sub_application' ? node.id : null, {
            id: diagramId,
            type: 'diagram',
            name: 'New Diagram',
            diagramNodes: [],
            createdAt: now,
            updatedAt: now,
          });
          setSelectedId(diagramId);
        },
      },
      {
        label: 'New Application',
        icon: '🏢',
        onClick: () => {
          const now = new Date().toISOString();
          addGroup(node.type === 'group' || node.type === 'application' || node.type === 'sub_application' ? node.id : null, {
            id: crypto.randomUUID(),
            type: 'application',
            name: 'New Application',
            expanded: true,
            children: [],
            createdAt: now,
            updatedAt: now,
          });
        },
      },
      {
        label: 'New Sub-Application',
        icon: '📦',
        onClick: () => {
          const now = new Date().toISOString();
          addGroup(node.type === 'group' || node.type === 'application' || node.type === 'sub_application' ? node.id : null, {
            id: crypto.randomUUID(),
            type: 'sub_application',
            name: 'New Sub-Application',
            expanded: true,
            children: [],
            createdAt: now,
            updatedAt: now,
          });
        },
      },
      {
        label: node.pinned ? 'Unpin' : 'Pin to Top',
        icon: node.pinned ? '📌' : '⭐',
        onClick: () => togglePin(contextMenu.nodeId),
      },
      {
        label: 'Duplicate',
        icon: '📋',
        onClick: () => duplicateNode(contextMenu.nodeId),
      },
      ...(node.type === 'wiki' ? [
        {
          label: node.template ? 'Remove Template' : 'Save as Template',
          icon: '📋',
          onClick: () => updateNode(contextMenu.nodeId, { template: !node.template }),
        },
      ] : []),
      {
        label: 'Rename',
        icon: '✏️',
        onClick: () => setRenamingId(contextMenu.nodeId),
      },
      ...(node.type === 'group' || node.type === 'application' || node.type === 'sub_application' ? [
        {
          label: 'Sort by Name',
          icon: '🔤',
          onClick: () => sortChildren(node.id, 'name'),
        },
        {
          label: 'Sort by Date',
          icon: '📅',
          onClick: () => sortChildren(node.id, 'date'),
        },
        {
          label: 'Sort by Type',
          icon: '🔠',
          onClick: () => sortChildren(node.id, 'type'),
        },
      ] : []),
      {
        label: 'Delete',
        icon: '🗑️',
        danger: true,
        onClick: () => setDeleteTarget(node),
      },
    ];
    return actions;
  }, [contextMenu, tree, addGroup, addLink, togglePin, duplicateNode, sortChildren, updateNode]);

  if (!loaded) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh', color: 'var(--text-tertiary)' }}>
        Loading...
      </div>
    );
  }

  const deleteChildCounts = deleteTarget
    ? countChildren(deleteTarget)
    : { links: 0, groups: 0 };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100vh' }} data-theme={darkMode ? 'dark' : 'light'}>
      <GradientHeader onImport={handleImport} onExport={handleExport} darkMode={darkMode} onToggleDark={() => setDarkMode(!darkMode)} />
      <SplitLayout
        left={
          <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
            <SidebarNav />
            {viewMode === 'tree' && (
              <>
                <PinnedSection />
                <TreePanel onContextMenu={handleContextMenu} />
              </>
            )}
            {viewMode === 'recent' && <RecentList />}
            {viewMode === 'tags' && <TagsPanel />}
            {viewMode === 'trash' && <TrashPanel />}
            {viewMode === 'templates' && <TemplatesPanel />}
            {viewMode === 'timeline' && <TimelineView />}
            {viewMode === 'schemas' && <SchemaEditor />}
            {viewMode === 'connectors' && <ConnectorTypeEditor />}
            {viewMode === 'appattrs' && <AppAttributeEditor />}
          </div>
        }
        right={
          <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
            <Breadcrumb />
            <div style={{ flex: 1, overflow: 'auto' }}>
              <DetailPanel />
            </div>
          </div>
        }
      />
      {contextMenu && (
        <ContextMenu
          x={contextMenu.x}
          y={contextMenu.y}
          actions={contextMenuActions()}
          onClose={() => setContextMenu(null)}
        />
      )}
      <DeleteConfirmDialog
        open={deleteTarget !== null}
        nodeName={deleteTarget?.name ?? ''}
        linksCount={deleteChildCounts.links}
        groupsCount={deleteChildCounts.groups}
        onConfirm={() => {
          if (deleteTarget) {
            softDelete(deleteTarget.id);
            showToast(`Moved "${deleteTarget.name}" to trash`);
          }
          setDeleteTarget(null);
        }}
        onCancel={() => setDeleteTarget(null)}
      />
      <ImportDialog
        open={importData !== null}
        data={importData}
        onImport={handleImportConfirm}
        onCancel={() => setImportData(null)}
      />
    </div>
  );
}

function App() {
  return (
    <ToastProvider>
      <AppContent />
    </ToastProvider>
  );
}

export default App;
