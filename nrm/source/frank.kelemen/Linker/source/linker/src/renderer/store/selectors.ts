import { useTreeStore } from './tree-store';
import { findNodeById, filterTree } from './tree-utils';
import type { TreeNode } from '../../shared/types';

export function useSelectedNode(): TreeNode | null {
  const tree = useTreeStore((s) => s.tree);
  const selectedId = useTreeStore((s) => s.selectedId);
  if (!selectedId) return null;
  return findNodeById(tree, selectedId);
}

export function useFilteredTree(): { tree: TreeNode[]; matchCount: number } {
  const tree = useTreeStore((s) => s.tree);
  const searchQuery = useTreeStore((s) => s.searchQuery);
  if (!searchQuery.trim()) return { tree, matchCount: 0 };
  const result = filterTree(tree, searchQuery.trim());
  return { tree: result.filtered, matchCount: result.matchCount };
}
