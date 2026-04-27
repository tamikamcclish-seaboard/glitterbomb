import type { TreeNode } from '../../shared/types';

export function findNodeById(tree: TreeNode[], id: string): TreeNode | null {
  for (const node of tree) {
    if (node.id === id) return node;
    if (node.children) {
      const found = findNodeById(node.children, id);
      if (found) return found;
    }
  }
  return null;
}

export function findNodeByName(tree: TreeNode[], name: string): TreeNode | null {
  const lower = name.toLowerCase();
  for (const node of tree) {
    if (node.type === 'wiki' && node.name.toLowerCase() === lower) return node;
    if (node.children) {
      const found = findNodeByName(node.children, name);
      if (found) return found;
    }
  }
  return null;
}

export function findParent(tree: TreeNode[], id: string): { parent: TreeNode | null; index: number } {
  for (const node of tree) {
    if (node.children) {
      const idx = node.children.findIndex((c) => c.id === id);
      if (idx !== -1) return { parent: node, index: idx };
      const found = findParent(node.children, id);
      if (found.parent !== null || found.index !== -1) return found;
    }
  }
  // Check top-level
  const topIdx = tree.findIndex((c) => c.id === id);
  if (topIdx !== -1) return { parent: null, index: topIdx };
  return { parent: null, index: -1 };
}

export function removeNode(tree: TreeNode[], id: string): TreeNode[] {
  return tree
    .filter((node) => node.id !== id)
    .map((node) => {
      if (node.children) {
        return { ...node, children: removeNode(node.children, id) };
      }
      return node;
    });
}

export function insertNode(
  tree: TreeNode[],
  parentId: string | null,
  node: TreeNode,
  index?: number,
): TreeNode[] {
  if (parentId === null) {
    const arr = [...tree];
    arr.splice(index ?? arr.length, 0, node);
    return arr;
  }
  return tree.map((n) => {
    if (n.id === parentId && n.children) {
      const children = [...n.children];
      children.splice(index ?? children.length, 0, node);
      return { ...n, children };
    }
    if (n.children) {
      return { ...n, children: insertNode(n.children, parentId, node, index) };
    }
    return n;
  });
}

export function updateNode(tree: TreeNode[], id: string, updates: Partial<TreeNode>): TreeNode[] {
  return tree.map((node) => {
    if (node.id === id) {
      return { ...node, ...updates, updatedAt: new Date().toISOString() };
    }
    if (node.children) {
      return { ...node, children: updateNode(node.children, id, updates) };
    }
    return node;
  });
}

export function moveNode(
  tree: TreeNode[],
  nodeId: string,
  targetParentId: string | null,
  targetIndex: number,
): TreeNode[] {
  const node = findNodeById(tree, nodeId);
  if (!node) return tree;
  const withoutNode = removeNode(tree, nodeId);
  return insertNode(withoutNode, targetParentId, node, targetIndex);
}

export function filterTree(tree: TreeNode[], query: string): { filtered: TreeNode[]; matchCount: number } {
  const lowerQuery = query.toLowerCase();
  let matchCount = 0;

  function filter(nodes: TreeNode[]): TreeNode[] {
    const result: TreeNode[] = [];
    for (const node of nodes) {
      if (node.type === 'link' || node.type === 'wiki' || node.type === 'diagram') {
        const matches =
          node.name.toLowerCase().includes(lowerQuery) ||
          (node.url?.toLowerCase().includes(lowerQuery) ?? false) ||
          (node.tags?.toLowerCase().includes(lowerQuery) ?? false) ||
          (node.notes?.toLowerCase().includes(lowerQuery) ?? false) ||
          (node.content?.toLowerCase().includes(lowerQuery) ?? false);
        if (matches) {
          matchCount++;
          result.push(node);
        }
      } else if (node.children) {
        const filteredChildren = filter(node.children);
        if (filteredChildren.length > 0) {
          result.push({ ...node, children: filteredChildren, expanded: true });
        } else if (node.name.toLowerCase().includes(lowerQuery)) {
          matchCount++;
          result.push({ ...node, children: [], expanded: true });
        }
      }
    }
    return result;
  }

  const filtered = filter(tree);
  return { filtered, matchCount };
}

export function countChildren(node: TreeNode): { links: number; groups: number } {
  let links = 0;
  let groups = 0;
  if (node.children) {
    for (const child of node.children) {
      if (child.type === 'group') {
        groups++;
        const sub = countChildren(child);
        links += sub.links;
        groups += sub.groups;
      } else {
        links++;
      }
    }
  }
  return { links, groups };
}

export function deepCloneNode(node: TreeNode): TreeNode {
  const now = new Date().toISOString();
  const clone: TreeNode = {
    ...node,
    id: crypto.randomUUID(),
    createdAt: now,
    updatedAt: now,
  };
  if (node.children) {
    clone.children = node.children.map((c) => deepCloneNode(c));
  }
  return clone;
}

export function collectAllTags(tree: TreeNode[]): Map<string, number> {
  const tags = new Map<string, number>();
  function walk(nodes: TreeNode[]) {
    for (const node of nodes) {
      if (node.tags) {
        for (const tag of node.tags.split(',').map((t) => t.trim()).filter(Boolean)) {
          tags.set(tag, (tags.get(tag) ?? 0) + 1);
        }
      }
      if (node.children) walk(node.children);
    }
  }
  walk(tree);
  return tags;
}

export function collectNodesByTag(tree: TreeNode[], tag: string): TreeNode[] {
  const results: TreeNode[] = [];
  function walk(nodes: TreeNode[]) {
    for (const node of nodes) {
      if (node.tags?.split(',').map((t) => t.trim()).includes(tag)) {
        results.push(node);
      }
      if (node.children) walk(node.children);
    }
  }
  walk(tree);
  return results;
}

export function collectAllNodes(tree: TreeNode[]): TreeNode[] {
  const results: TreeNode[] = [];
  function walk(nodes: TreeNode[]) {
    for (const node of nodes) {
      results.push(node);
      if (node.children) walk(node.children);
    }
  }
  walk(tree);
  return results;
}

export function getAncestorPath(tree: TreeNode[], targetId: string): TreeNode[] {
  function walk(nodes: TreeNode[], path: TreeNode[]): TreeNode[] | null {
    for (const node of nodes) {
      if (node.id === targetId) return [...path, node];
      if (node.children) {
        const result = walk(node.children, [...path, node]);
        if (result) return result;
      }
    }
    return null;
  }
  return walk(tree, []) ?? [];
}

export function findBacklinks(tree: TreeNode[], targetName: string): TreeNode[] {
  const results: TreeNode[] = [];
  const pattern = `[[${targetName}]]`;
  function walk(nodes: TreeNode[]) {
    for (const node of nodes) {
      if (node.type === 'wiki' && node.content?.includes(pattern)) {
        results.push(node);
      }
      if (node.children) walk(node.children);
    }
  }
  walk(tree);
  return results;
}

export interface SearchResult {
  node: TreeNode;
  snippet: string;
  matchField: 'name' | 'url' | 'tags' | 'content' | 'notes';
}

/**
 * Full-text search with snippets — returns matching nodes with a
 * context snippet showing where the match was found.
 */
export function searchWithSnippets(tree: TreeNode[], query: string): SearchResult[] {
  if (!query.trim()) return [];
  const lq = query.toLowerCase();
  const results: SearchResult[] = [];

  function excerpt(text: string, q: string, radius = 40): string {
    const plain = text.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
    const idx = plain.toLowerCase().indexOf(q);
    if (idx === -1) return plain.substring(0, radius * 2);
    const start = Math.max(0, idx - radius);
    const end = Math.min(plain.length, idx + q.length + radius);
    let s = '';
    if (start > 0) s += '...';
    s += plain.substring(start, end);
    if (end < plain.length) s += '...';
    return s;
  }

  function walk(nodes: TreeNode[]) {
    for (const node of nodes) {
      if (node.name.toLowerCase().includes(lq)) {
        results.push({ node, snippet: node.name, matchField: 'name' });
      } else if (node.content && node.content.toLowerCase().includes(lq)) {
        results.push({ node, snippet: excerpt(node.content, lq), matchField: 'content' });
      } else if (node.url && node.url.toLowerCase().includes(lq)) {
        results.push({ node, snippet: node.url, matchField: 'url' });
      } else if (node.tags && node.tags.toLowerCase().includes(lq)) {
        results.push({ node, snippet: `Tag: ${node.tags}`, matchField: 'tags' });
      } else if (node.notes && node.notes.toLowerCase().includes(lq)) {
        results.push({ node, snippet: excerpt(node.notes, lq), matchField: 'notes' });
      }
      if (node.children) walk(node.children);
    }
  }
  walk(tree);
  return results;
}
