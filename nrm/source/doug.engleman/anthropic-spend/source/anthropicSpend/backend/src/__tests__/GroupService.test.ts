// Verifies: SPEC.md F20-F28 — Group CRUD: create, rename, delete, key assignment
// Verifies: PLAN.md §6.1 — unit tests for GroupService with isolated file system
// fs module is mocked in-memory so tests never touch backend/data/groups.json

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { GroupService } from '../services/GroupService.js';
import { GroupError } from '../types/index.js';

// ── In-memory fs mock ────────────────────────────────────────────────────────
// vi.hoisted ensures `mockStore` is initialized before vi.mock factory runs
const mockStore = vi.hoisted(() => ({
  files: new Map<string, string>(),
}));

vi.mock('fs', () => {
  function existsSync(p: string): boolean {
    return mockStore.files.has(p);
  }
  function readFileSync(p: string, _enc?: unknown): string {
    if (!mockStore.files.has(p)) {
      throw Object.assign(new Error(`ENOENT: no such file or directory, open '${p}'`), {
        code: 'ENOENT',
      });
    }
    return mockStore.files.get(p) as string;
  }
  function writeFileSync(p: string, data: string): void {
    mockStore.files.set(p, data);
  }
  function mkdirSync(_p: string, _opts?: unknown): void {
    // no-op: directory always considered created
  }

  const impl = { existsSync, readFileSync, writeFileSync, mkdirSync };
  return { ...impl, default: impl };
});

// ── Test isolation ────────────────────────────────────────────────────────────
// Clear the in-memory file system before each test so every test starts fresh
beforeEach(() => {
  mockStore.files.clear();
});

// ── listGroups() ──────────────────────────────────────────────────────────────

describe('GroupService.listGroups()', () => {
  it('returns empty array when groups.json does not exist', () => {
    // Arrange — files map is empty (cleared in beforeEach)
    // Act
    const result = GroupService.listGroups();
    // Assert
    expect(result).toEqual([]);
  });

  it('returns existing groups after creation', () => {
    // Arrange
    GroupService.createGroup('Engineering');
    GroupService.createGroup('Finance');
    // Act
    const result = GroupService.listGroups();
    // Assert
    expect(result).toHaveLength(2);
    expect(result.map(g => g.name)).toContain('Engineering');
    expect(result.map(g => g.name)).toContain('Finance');
  });
});

// ── createGroup() ─────────────────────────────────────────────────────────────

describe('GroupService.createGroup()', () => {
  it('creates a group with a UUID id and ISO 8601 createdAt', () => {
    // Act
    const group = GroupService.createGroup('IT');
    // Assert
    expect(group.name).toBe('IT');
    expect(group.id).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
    );
    // createdAt must be a valid ISO 8601 date string
    expect(() => new Date(group.createdAt)).not.toThrow();
    expect(new Date(group.createdAt).toISOString()).toBe(group.createdAt);
  });

  it('trims whitespace from group name', () => {
    // Act
    const group = GroupService.createGroup('  Ops  ');
    // Assert
    expect(group.name).toBe('Ops');
  });

  it('throws GroupError with INVALID_GROUP_NAME for empty string', () => {
    // Act & Assert
    expect(() => GroupService.createGroup('')).toThrow(GroupError);
    try {
      GroupService.createGroup('');
    } catch (err) {
      expect(err).toBeInstanceOf(GroupError);
      expect((err as GroupError).code).toBe('INVALID_GROUP_NAME');
    }
  });

  it('throws GroupError with INVALID_GROUP_NAME for whitespace-only name', () => {
    // Act & Assert
    expect(() => GroupService.createGroup('   ')).toThrow(GroupError);
    try {
      GroupService.createGroup('   ');
    } catch (err) {
      expect((err as GroupError).code).toBe('INVALID_GROUP_NAME');
    }
  });

  it('throws GroupError with DUPLICATE_GROUP_NAME when same name created twice', () => {
    // Arrange
    GroupService.createGroup('IT');
    // Act & Assert
    expect(() => GroupService.createGroup('IT')).toThrow(GroupError);
    try {
      GroupService.createGroup('IT');
    } catch (err) {
      expect(err).toBeInstanceOf(GroupError);
      expect((err as GroupError).code).toBe('DUPLICATE_GROUP_NAME');
    }
  });

  it('duplicate detection is case-insensitive', () => {
    // Arrange
    GroupService.createGroup('Finance');
    // Act & Assert — 'finance' should conflict with 'Finance'
    expect(() => GroupService.createGroup('finance')).toThrow(GroupError);
    try {
      GroupService.createGroup('FINANCE');
    } catch (err) {
      expect((err as GroupError).code).toBe('DUPLICATE_GROUP_NAME');
    }
  });

  it('persists the new group — listGroups() returns it', () => {
    // Act
    GroupService.createGroup('Analytics');
    // Assert
    const groups = GroupService.listGroups();
    expect(groups).toHaveLength(1);
    expect(groups[0].name).toBe('Analytics');
  });
});

// ── renameGroup() ──────────────────────────────────────────────────────────────

describe('GroupService.renameGroup()', () => {
  it('updates name and returns the updated group', () => {
    // Arrange
    const created = GroupService.createGroup('OldName');
    // Act
    const updated = GroupService.renameGroup(created.id, 'New Name');
    // Assert
    expect(updated.id).toBe(created.id);
    expect(updated.name).toBe('New Name');
  });

  it('persists the rename — listGroups() reflects the new name', () => {
    // Arrange
    const group = GroupService.createGroup('Temp');
    GroupService.renameGroup(group.id, 'Renamed');
    // Act
    const groups = GroupService.listGroups();
    // Assert
    expect(groups[0].name).toBe('Renamed');
  });

  it('throws GroupError with GROUP_NOT_FOUND for unknown id', () => {
    // Act & Assert
    expect(() => GroupService.renameGroup('nonexistent-id', 'x')).toThrow(GroupError);
    try {
      GroupService.renameGroup('00000000-0000-0000-0000-000000000000', 'x');
    } catch (err) {
      expect(err).toBeInstanceOf(GroupError);
      expect((err as GroupError).code).toBe('GROUP_NOT_FOUND');
    }
  });

  it('throws GroupError with INVALID_GROUP_NAME for empty rename target', () => {
    // Arrange
    const group = GroupService.createGroup('ValidGroup');
    // Act & Assert
    expect(() => GroupService.renameGroup(group.id, '')).toThrow(GroupError);
    try {
      GroupService.renameGroup(group.id, '');
    } catch (err) {
      expect((err as GroupError).code).toBe('INVALID_GROUP_NAME');
    }
  });

  it('throws GroupError with DUPLICATE_GROUP_NAME when renaming to existing name', () => {
    // Arrange
    const g1 = GroupService.createGroup('Alpha');
    GroupService.createGroup('Beta');
    // Act & Assert — renaming g1 to 'Beta' should conflict
    try {
      GroupService.renameGroup(g1.id, 'Beta');
      expect.fail('Should have thrown');
    } catch (err) {
      expect((err as GroupError).code).toBe('DUPLICATE_GROUP_NAME');
    }
  });
});

// ── deleteGroup() ──────────────────────────────────────────────────────────────

describe('GroupService.deleteGroup()', () => {
  it('removes the group from the list', () => {
    // Arrange
    const group = GroupService.createGroup('ToDelete');
    expect(GroupService.listGroups()).toHaveLength(1);
    // Act
    GroupService.deleteGroup(group.id);
    // Assert
    expect(GroupService.listGroups()).toHaveLength(0);
  });

  it('throws GroupError with GROUP_NOT_FOUND when id does not exist', () => {
    // Act & Assert
    expect(() => GroupService.deleteGroup('no-such-id')).toThrow(GroupError);
    try {
      GroupService.deleteGroup('no-such-id');
    } catch (err) {
      expect((err as GroupError).code).toBe('GROUP_NOT_FOUND');
    }
  });

  it('nullifies key assignments for keys that belonged to the deleted group', () => {
    // Arrange — create group, assign two keys to it
    const group = GroupService.createGroup('ToDelete');
    GroupService.assignKey('keyA', group.id);
    GroupService.assignKey('keyB', group.id);
    expect(GroupService.getAssignment('keyA')).toBe(group.id);
    expect(GroupService.getAssignment('keyB')).toBe(group.id);
    // Act
    GroupService.deleteGroup(group.id);
    // Assert — both keys should now have null assignment
    expect(GroupService.getAssignment('keyA')).toBeNull();
    expect(GroupService.getAssignment('keyB')).toBeNull();
  });

  it('does not affect key assignments for other groups', () => {
    // Arrange — two groups, keys in each
    const g1 = GroupService.createGroup('GroupOne');
    const g2 = GroupService.createGroup('GroupTwo');
    GroupService.assignKey('keyInG1', g1.id);
    GroupService.assignKey('keyInG2', g2.id);
    // Act — delete only g1
    GroupService.deleteGroup(g1.id);
    // Assert — keyInG2 still assigned to g2
    expect(GroupService.getAssignment('keyInG2')).toBe(g2.id);
  });
});

// ── assignKey() + getAssignment() ─────────────────────────────────────────────

describe('GroupService.assignKey() + getAssignment()', () => {
  it('stores assignment: getAssignment() returns the groupId after assign', () => {
    // Arrange
    const group = GroupService.createGroup('Analytics');
    // Act
    GroupService.assignKey('keyA', group.id);
    // Assert
    expect(GroupService.getAssignment('keyA')).toBe(group.id);
  });

  it('unassigns key: assignKey(keyId, null) → getAssignment() returns null', () => {
    // Arrange — first assign, then unassign
    const group = GroupService.createGroup('Analytics');
    GroupService.assignKey('keyA', group.id);
    expect(GroupService.getAssignment('keyA')).toBe(group.id);
    // Act
    GroupService.assignKey('keyA', null);
    // Assert
    expect(GroupService.getAssignment('keyA')).toBeNull();
  });

  it('getAssignment() returns null for a key that was never assigned', () => {
    // No setup needed
    expect(GroupService.getAssignment('neverAssignedKey')).toBeNull();
  });

  it('throws GroupError with GROUP_NOT_FOUND when assigning to non-existent group', () => {
    // Act & Assert
    expect(() => GroupService.assignKey('keyX', 'phantom-group-id')).toThrow(GroupError);
    try {
      GroupService.assignKey('keyX', 'phantom-group-id');
    } catch (err) {
      expect((err as GroupError).code).toBe('GROUP_NOT_FOUND');
    }
  });

  it('reassigns key from one group to another', () => {
    // Arrange
    const g1 = GroupService.createGroup('Group1');
    const g2 = GroupService.createGroup('Group2');
    GroupService.assignKey('keyA', g1.id);
    expect(GroupService.getAssignment('keyA')).toBe(g1.id);
    // Act — reassign to g2
    GroupService.assignKey('keyA', g2.id);
    // Assert
    expect(GroupService.getAssignment('keyA')).toBe(g2.id);
  });
});
