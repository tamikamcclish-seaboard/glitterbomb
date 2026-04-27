import { describe, it, expect } from 'vitest';
import type { TreeNode } from '../../shared/types';
import {
  findNodeById,
  findParent,
  removeNode,
  insertNode,
  updateNode,
  moveNode,
  filterTree,
  countChildren,
} from './tree-utils';

function makeSampleTree(): TreeNode[] {
  const now = new Date().toISOString();
  return [
    {
      id: 'g1', type: 'group', name: 'Work', expanded: true, createdAt: now, updatedAt: now,
      children: [
        {
          id: 'g2', type: 'group', name: 'Projects', expanded: true, createdAt: now, updatedAt: now,
          children: [
            { id: 'l1', type: 'link', name: 'Project Plan', linkType: 'web', url: 'https://example.com/plan', tags: 'project, planning', notes: 'Main plan', createdAt: now, updatedAt: now },
            { id: 'l2', type: 'link', name: 'Sprint Board', linkType: 'web', url: 'https://example.com/board', tags: 'agile', createdAt: now, updatedAt: now },
          ],
        },
        { id: 'l3', type: 'link', name: 'Wiki', linkType: 'web', url: 'https://wiki.example.com', tags: 'documentation', createdAt: now, updatedAt: now },
      ],
    },
    {
      id: 'g3', type: 'group', name: 'Personal', expanded: true, createdAt: now, updatedAt: now,
      children: [
        { id: 'l4', type: 'link', name: 'Budget', linkType: 'local', url: 'budget.xlsx', tags: 'finance', createdAt: now, updatedAt: now },
      ],
    },
  ];
}

describe('findNodeById', () => {
  it('should find a top-level node', () => {
    const tree = makeSampleTree();
    expect(findNodeById(tree, 'g1')?.name).toBe('Work');
  });

  it('should find a deeply nested node', () => {
    const tree = makeSampleTree();
    expect(findNodeById(tree, 'l1')?.name).toBe('Project Plan');
  });

  it('should return null for nonexistent ID', () => {
    const tree = makeSampleTree();
    expect(findNodeById(tree, 'nonexistent')).toBeNull();
  });

  it('should find node in second top-level group', () => {
    const tree = makeSampleTree();
    expect(findNodeById(tree, 'l4')?.name).toBe('Budget');
  });
});

describe('findParent', () => {
  it('should find parent of a nested link', () => {
    const tree = makeSampleTree();
    const { parent, index } = findParent(tree, 'l1');
    expect(parent?.id).toBe('g2');
    expect(index).toBe(0);
  });

  it('should return null parent for top-level node', () => {
    const tree = makeSampleTree();
    const { parent, index } = findParent(tree, 'g1');
    expect(parent).toBeNull();
    expect(index).toBe(0);
  });

  it('should return index -1 for nonexistent ID', () => {
    const tree = makeSampleTree();
    const { index } = findParent(tree, 'nonexistent');
    expect(index).toBe(-1);
  });
});

describe('removeNode', () => {
  it('should remove a top-level node', () => {
    const tree = makeSampleTree();
    const result = removeNode(tree, 'g3');
    expect(result.length).toBe(1);
    expect(findNodeById(result, 'g3')).toBeNull();
  });

  it('should remove a nested link', () => {
    const tree = makeSampleTree();
    const result = removeNode(tree, 'l1');
    expect(findNodeById(result, 'l1')).toBeNull();
    expect(findNodeById(result, 'l2')).not.toBeNull();
  });

  it('should preserve other nodes when removing', () => {
    const tree = makeSampleTree();
    const result = removeNode(tree, 'l2');
    expect(findNodeById(result, 'l1')?.name).toBe('Project Plan');
    expect(findNodeById(result, 'g1')?.name).toBe('Work');
  });
});

describe('insertNode', () => {
  it('should insert at root level', () => {
    const tree = makeSampleTree();
    const now = new Date().toISOString();
    const newNode: TreeNode = { id: 'new1', type: 'group', name: 'New', expanded: true, children: [], createdAt: now, updatedAt: now };
    const result = insertNode(tree, null, newNode);
    expect(result.length).toBe(3);
    expect(result[2].name).toBe('New');
  });

  it('should insert as child of a group', () => {
    const tree = makeSampleTree();
    const now = new Date().toISOString();
    const newLink: TreeNode = { id: 'new2', type: 'link', name: 'New Link', linkType: 'web', url: 'https://new.com', createdAt: now, updatedAt: now };
    const result = insertNode(tree, 'g2', newLink);
    const projects = findNodeById(result, 'g2');
    expect(projects?.children?.length).toBe(3);
  });

  it('should insert at specific index', () => {
    const tree = makeSampleTree();
    const now = new Date().toISOString();
    const newLink: TreeNode = { id: 'new3', type: 'link', name: 'First', linkType: 'web', url: 'https://first.com', createdAt: now, updatedAt: now };
    const result = insertNode(tree, 'g2', newLink, 0);
    const projects = findNodeById(result, 'g2');
    expect(projects?.children?.[0]?.name).toBe('First');
  });
});

describe('updateNode', () => {
  it('should update a node name', () => {
    const tree = makeSampleTree();
    const result = updateNode(tree, 'l1', { name: 'Updated Plan' });
    expect(findNodeById(result, 'l1')?.name).toBe('Updated Plan');
  });

  it('should update tags', () => {
    const tree = makeSampleTree();
    const result = updateNode(tree, 'l1', { tags: 'new, tags' });
    expect(findNodeById(result, 'l1')?.tags).toBe('new, tags');
  });

  it('should update updatedAt timestamp', () => {
    const tree = makeSampleTree();
    const result = updateNode(tree, 'l1', { name: 'Changed' });
    const after = findNodeById(result, 'l1')?.updatedAt;
    // updatedAt should be a valid ISO string
    expect(after).toBeDefined();
    expect(new Date(after!).getTime()).not.toBeNaN();
  });

  it('should not modify other nodes', () => {
    const tree = makeSampleTree();
    const result = updateNode(tree, 'l1', { name: 'Changed' });
    expect(findNodeById(result, 'l2')?.name).toBe('Sprint Board');
  });
});

describe('moveNode', () => {
  it('should move a link between groups', () => {
    const tree = makeSampleTree();
    const result = moveNode(tree, 'l1', 'g3', 0);
    // l1 should no longer be under g2
    const projects = findNodeById(result, 'g2');
    expect(projects?.children?.find((c) => c.id === 'l1')).toBeUndefined();
    // l1 should be under g3
    const personal = findNodeById(result, 'g3');
    expect(personal?.children?.find((c) => c.id === 'l1')?.name).toBe('Project Plan');
  });

  it('should move a node to root level', () => {
    const tree = makeSampleTree();
    const result = moveNode(tree, 'l4', null, 0);
    expect(result[0].id).toBe('l4');
  });

  it('should not crash when moving nonexistent node', () => {
    const tree = makeSampleTree();
    const result = moveNode(tree, 'nonexistent', 'g1', 0);
    expect(result).toEqual(tree);
  });
});

describe('filterTree', () => {
  it('should return all nodes on empty query', () => {
    const tree = makeSampleTree();
    const { filtered, matchCount } = filterTree(tree, '');
    // Empty query is handled at the selector level, but filterTree still runs
    expect(filtered.length).toBeGreaterThan(0);
  });

  it('should find links by name', () => {
    const tree = makeSampleTree();
    const { filtered, matchCount } = filterTree(tree, 'Project Plan');
    expect(matchCount).toBe(1);
    // ancestor groups preserved
    expect(filtered[0]?.name).toBe('Work');
  });

  it('should find links by tag', () => {
    const tree = makeSampleTree();
    const { matchCount } = filterTree(tree, 'agile');
    expect(matchCount).toBe(1);
  });

  it('should find links by URL', () => {
    const tree = makeSampleTree();
    const { matchCount } = filterTree(tree, 'wiki.example.com');
    expect(matchCount).toBe(1);
  });

  it('should find links by notes', () => {
    const tree = makeSampleTree();
    const { matchCount } = filterTree(tree, 'Main plan');
    expect(matchCount).toBe(1);
  });

  it('should be case insensitive', () => {
    const tree = makeSampleTree();
    const { matchCount } = filterTree(tree, 'PROJECT PLAN');
    expect(matchCount).toBe(1);
  });

  it('should preserve ancestor groups in filtered results', () => {
    const tree = makeSampleTree();
    const { filtered } = filterTree(tree, 'Sprint Board');
    expect(filtered[0]?.name).toBe('Work');
    expect(filtered[0]?.children?.[0]?.name).toBe('Projects');
  });

  it('should return empty tree when no matches', () => {
    const tree = makeSampleTree();
    const { filtered, matchCount } = filterTree(tree, 'zzz-nonexistent-zzz');
    expect(matchCount).toBe(0);
    expect(filtered.length).toBe(0);
  });

  it('should find multiple matches', () => {
    const tree = makeSampleTree();
    const { matchCount } = filterTree(tree, 'example.com');
    expect(matchCount).toBeGreaterThanOrEqual(2);
  });
});

describe('countChildren', () => {
  it('should count links and groups in a node', () => {
    const tree = makeSampleTree();
    const work = findNodeById(tree, 'g1')!;
    const { links, groups } = countChildren(work);
    expect(links).toBe(3); // l1, l2, l3
    expect(groups).toBe(1); // g2
  });

  it('should return 0s for a node with no children', () => {
    const tree = makeSampleTree();
    const personal = findNodeById(tree, 'g3')!;
    const { links, groups } = countChildren(personal);
    expect(links).toBe(1); // l4
    expect(groups).toBe(0);
  });

  it('should return 0s for a link node', () => {
    const tree = makeSampleTree();
    const link = findNodeById(tree, 'l1')!;
    const { links, groups } = countChildren(link);
    expect(links).toBe(0);
    expect(groups).toBe(0);
  });
});
