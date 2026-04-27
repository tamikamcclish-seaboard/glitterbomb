import { useState, useCallback } from 'react';
import { useFilteredTree } from '../store/selectors';
import { useTreeStore } from '../store/tree-store';
import { TreeNodeComponent } from './TreeNode';
import { SearchBar } from './SearchBar';
import type { TreeNode } from '../../shared/types';

interface TreePanelProps {
  onContextMenu: (e: React.MouseEvent, nodeId: string) => void;
}

export function TreePanel({ onContextMenu }: TreePanelProps) {
  const { tree } = useFilteredTree();
  const addLink = useTreeStore((s) => s.addLink);
  const moveNodeAction = useTreeStore((s) => s.moveNode);
  const [dropHighlight, setDropHighlight] = useState(false);
  const [dragOverNodeId, setDragOverNodeId] = useState<string | null>(null);

  const createLinkFromDrop = useCallback(
    (name: string, url: string, linkType: 'web' | 'local' | 'onedrive', parentId: string | null) => {
      const now = new Date().toISOString();
      const node: TreeNode = {
        id: crypto.randomUUID(),
        type: 'link',
        name,
        linkType,
        url,
        createdAt: now,
        updatedAt: now,
      };
      addLink(parentId, node);
    },
    [addLink],
  );

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setDropHighlight(false);

      const treeDragData = e.dataTransfer.getData('application/linker-node');
      if (treeDragData) {
        // Tree reorder — drop on panel background = move to root
        try {
          const { nodeId } = JSON.parse(treeDragData);
          moveNodeAction(nodeId, null, tree.length);
        } catch { /* ignore */ }
        return;
      }

      // Check for files from OS
      if (e.dataTransfer.files.length > 0) {
        for (const file of Array.from(e.dataTransfer.files)) {
          createLinkFromDrop(file.name, file.name, 'local', null);
        }
        return;
      }

      // Check for URLs
      const uriList = e.dataTransfer.getData('text/uri-list');
      const textData = e.dataTransfer.getData('text/plain');
      const url = uriList || textData;
      if (url && (url.startsWith('http://') || url.startsWith('https://'))) {
        const name = extractNameFromUrl(url);
        createLinkFromDrop(name, url, 'web', null);
      }
    },
    [createLinkFromDrop, moveNodeAction, tree.length],
  );

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'copy';
    setDropHighlight(true);
  }, []);

  const handleDragLeave = useCallback(() => {
    setDropHighlight(false);
  }, []);

  return (
    <>
      <SearchBar />
      <div
        role="tree"
        aria-label="Link tree"
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        style={{
          flex: 1,
          overflow: 'auto',
          padding: '8px 0',
          border: dropHighlight ? '2px dashed var(--primary)' : '2px solid transparent',
          transition: 'border 0.2s var(--ease)',
        }}
      >
        {tree.length === 0 ? (
          <div
            style={{
              padding: '40px 20px',
              textAlign: 'center',
              color: 'var(--text-tertiary)',
              fontSize: 13,
            }}
          >
            <div style={{ fontSize: 32, marginBottom: 8 }}>📂</div>
            <div>No links yet</div>
            <div style={{ fontSize: 12, marginTop: 4 }}>
              Drag a file or URL here to add a link
            </div>
          </div>
        ) : (
          tree.map((node) => (
            <TreeNodeComponent
              key={node.id}
              node={node}
              level={0}
              onContextMenu={onContextMenu}
              onExternalDrop={createLinkFromDrop}
              dragOverNodeId={dragOverNodeId}
              setDragOverNodeId={setDragOverNodeId}
            />
          ))
        )}
      </div>
    </>
  );
}

function extractNameFromUrl(url: string): string {
  try {
    const parsed = new URL(url);
    const pathParts = parsed.pathname.split('/').filter(Boolean);
    if (pathParts.length > 0) {
      const last = pathParts[pathParts.length - 1];
      return decodeURIComponent(last).replace(/[-_]/g, ' ');
    }
    return parsed.hostname;
  } catch {
    return url.slice(0, 50);
  }
}
