import { useState, useCallback } from 'react';
import type { TreeNode as TreeNodeType } from '../../shared/types';
import { useTreeStore } from '../store/tree-store';
import { findParent } from '../store/tree-utils';

interface TreeNodeProps {
  node: TreeNodeType;
  level: number;
  onContextMenu: (e: React.MouseEvent, nodeId: string) => void;
  onExternalDrop: (name: string, url: string, linkType: 'web' | 'local' | 'onedrive', parentId: string | null) => void;
  dragOverNodeId: string | null;
  setDragOverNodeId: (id: string | null) => void;
}

function getNodeIcon(node: TreeNodeType): string {
  if (node.type === 'group') return '📁';
  if (node.type === 'wiki') return '📝';
  if (node.type === 'diagram') return '🧠';
  if (node.type === 'application') return '🏢';
  if (node.type === 'sub_application') return '📦';
  switch (node.linkType) {
    case 'web': return '🌐';
    case 'onedrive': return '☁️';
    case 'local':
    default: return '🔗';
  }
}

export function TreeNodeComponent({ node, level, onContextMenu, onExternalDrop, dragOverNodeId, setDragOverNodeId }: TreeNodeProps) {
  const selectedId = useTreeStore((s) => s.selectedId);
  const setSelectedId = useTreeStore((s) => s.setSelectedId);
  const toggleExpanded = useTreeStore((s) => s.toggleExpanded);
  const moveNodeAction = useTreeStore((s) => s.moveNode);
  const isSelected = selectedId === node.id;
  const isGroup = node.type === 'group' || node.type === 'application' || node.type === 'sub_application';
  const isExpanded = node.expanded ?? false;
  const isDragOver = dragOverNodeId === node.id;

  const [dropPosition, setDropPosition] = useState<'before' | 'inside' | 'after' | null>(null);

  const handleDragStart = useCallback((e: React.DragEvent) => {
    e.dataTransfer.setData('application/linker-node', JSON.stringify({ nodeId: node.id }));
    e.dataTransfer.effectAllowed = 'all';
  }, [node.id]);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragOverNodeId(node.id);

    // Determine drop position based on cursor location relative to the row
    const rect = e.currentTarget.getBoundingClientRect();
    const y = e.clientY - rect.top;
    const height = rect.height;

    if (isGroup) {
      if (y < height * 0.25) setDropPosition('before');
      else if (y > height * 0.75) setDropPosition('after');
      else setDropPosition('inside');
    } else {
      if (y < height * 0.5) setDropPosition('before');
      else setDropPosition('after');
    }

    // Check if this is a tree reorder (internal) or external drop
    const hasLinkerData = e.dataTransfer.types.includes('application/linker-node');
    e.dataTransfer.dropEffect = hasLinkerData ? 'move' : 'copy';
  }, [isGroup, node.id, setDragOverNodeId]);

  const handleDragLeave = useCallback(() => {
    setDragOverNodeId(null);
    setDropPosition(null);
  }, [setDragOverNodeId]);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragOverNodeId(null);
    setDropPosition(null);

    const treeDragData = e.dataTransfer.getData('application/linker-node');
    if (treeDragData) {
      // Internal tree reorder or relationship creation
      try {
        const { nodeId } = JSON.parse(treeDragData);
        if (nodeId === node.id) return; // Can't drop on self

        // Hold Shift while dropping to create a RELATIONSHIP instead of moving
        if (e.shiftKey) {
          useTreeStore.getState().addRelationship(nodeId, node.id);
          return;
        }

        if (dropPosition === 'inside' && isGroup) {
          moveNodeAction(nodeId, node.id, node.children?.length ?? 0);
        } else if (dropPosition === 'before' || dropPosition === 'after') {
          const tree = useTreeStore.getState().tree;
          const { parent, index } = findParent(tree, node.id);
          const targetIndex = dropPosition === 'before' ? index : index + 1;
          moveNodeAction(nodeId, parent?.id ?? null, targetIndex);
        }
      } catch { /* ignore */ }
      return;
    }

    // External drop (OS files / URLs)
    const targetParentId = isGroup ? node.id : null;

    if (e.dataTransfer.files.length > 0) {
      for (const file of Array.from(e.dataTransfer.files)) {
        onExternalDrop(file.name, file.name, 'local', targetParentId);
      }
      return;
    }

    const uriList = e.dataTransfer.getData('text/uri-list');
    const textData = e.dataTransfer.getData('text/plain');
    const url = uriList || textData;
    if (url && (url.startsWith('http://') || url.startsWith('https://'))) {
      try {
        const parsed = new URL(url);
        const pathParts = parsed.pathname.split('/').filter(Boolean);
        const name = pathParts.length > 0
          ? decodeURIComponent(pathParts[pathParts.length - 1]).replace(/[-_]/g, ' ')
          : parsed.hostname;
        onExternalDrop(name, url, 'web', targetParentId);
      } catch {
        onExternalDrop(url.slice(0, 50), url, 'web', targetParentId);
      }
    }
  }, [node, isGroup, dropPosition, moveNodeAction, onExternalDrop, setDragOverNodeId]);

  return (
    <div role="treeitem" aria-level={level} aria-selected={isSelected} aria-expanded={isGroup ? isExpanded : undefined}>
      {isDragOver && dropPosition === 'before' && (
        <div style={{ height: 2, background: 'var(--primary)', marginLeft: 12 + level * 20 }} />
      )}
      <div
        draggable
        onDragStart={handleDragStart}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={() => {
          if (isGroup) {
            toggleExpanded(node.id);
            // For application/sub_application, also select so attributes panel shows
            if (node.type === 'application' || node.type === 'sub_application') {
              setSelectedId(node.id);
            }
          } else {
            setSelectedId(node.id);
          }
        }}
        onContextMenu={(e) => onContextMenu(e, node.id)}
        style={{
          display: 'flex',
          alignItems: 'center',
          padding: '4px 12px',
          paddingLeft: 12 + level * 20,
          cursor: 'pointer',
          background: isDragOver && dropPosition === 'inside'
            ? 'rgba(2,81,155,0.08)'
            : isSelected ? 'var(--card-bg)' : 'transparent',
          borderLeft: isSelected ? '3px solid var(--primary)' : '3px solid transparent',
          transition: 'background 0.15s var(--ease)',
          fontSize: 13,
          userSelect: 'none',
          minHeight: 32,
        }}
        onMouseEnter={(e) => {
          if (!isSelected && !isDragOver) (e.currentTarget.style.background = 'rgba(0,0,0,0.03)');
        }}
        onMouseLeave={(e) => {
          if (!isSelected && !isDragOver) (e.currentTarget.style.background = 'transparent');
        }}
      >
        {isGroup && (
          <span
            style={{
              display: 'inline-block',
              fontSize: 10,
              marginRight: 4,
              transform: isExpanded ? 'rotate(90deg)' : 'rotate(0deg)',
              transition: 'transform 0.2s var(--ease)',
              width: 16,
              textAlign: 'center',
            }}
          >
            ▶
          </span>
        )}
        {!isGroup && <span style={{ width: 16, marginRight: 4 }} />}
        <span style={{ marginRight: 6 }}>{getNodeIcon(node)}</span>
        <span
          style={{
            flex: 1,
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
            fontWeight: isGroup ? 600 : 400,
            color: isSelected ? 'var(--primary)' : 'var(--body)',
          }}
        >
          {node.name}
        </span>
        {node.type === 'link' && node.linkType && (
          <span
            style={{
              fontSize: 10,
              padding: '1px 6px',
              borderRadius: 10,
              background:
                node.linkType === 'web'
                  ? 'rgba(33,150,243,0.1)'
                  : node.linkType === 'onedrive'
                  ? 'rgba(76,175,80,0.1)'
                  : 'rgba(255,152,0,0.1)',
              color:
                node.linkType === 'web'
                  ? 'var(--info)'
                  : node.linkType === 'onedrive'
                  ? 'var(--success)'
                  : 'var(--warning)',
              fontWeight: 600,
              textTransform: 'uppercase',
              letterSpacing: 0.5,
            }}
          >
            {node.linkType}
          </span>
        )}
        {node.type === 'wiki' && (
          <span
            style={{
              fontSize: 10,
              padding: '1px 6px',
              borderRadius: 10,
              background: 'rgba(156,39,176,0.1)',
              color: 'var(--tag-text)',
              fontWeight: 600,
              textTransform: 'uppercase',
              letterSpacing: 0.5,
            }}
          >
            wiki
          </span>
        )}
      </div>
      {isDragOver && dropPosition === 'after' && (
        <div style={{ height: 2, background: 'var(--primary)', marginLeft: 12 + level * 20 }} />
      )}
      {isGroup && isExpanded && node.children && (
        <div role="group">
          {node.children.map((child) => (
            <TreeNodeComponent
              key={child.id}
              node={child}
              level={level + 1}
              onContextMenu={onContextMenu}
              onExternalDrop={onExternalDrop}
              dragOverNodeId={dragOverNodeId}
              setDragOverNodeId={setDragOverNodeId}
            />
          ))}
        </div>
      )}
    </div>
  );
}
