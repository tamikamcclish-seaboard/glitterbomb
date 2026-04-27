import { create } from 'zustand';
import * as groupService from '../services/groupService';
import { assignKeyToGroup } from '../services/keyService';

export interface Group { id: string; name: string; createdAt: string; }

interface GroupState {
  groups: Group[];
  keyAssignments: Record<string, string | null>;
  isLoading: boolean;
  error: string | null;
  fetchGroups: () => Promise<void>;
  createGroup: (name: string) => Promise<Group>;
  renameGroup: (id: string, name: string) => Promise<void>;
  deleteGroup: (id: string) => Promise<void>;
  assignKey: (keyId: string, groupId: string | null) => Promise<void>;
  clearError: () => void;
}

export const useGroupStore = create<GroupState>((set) => ({
  groups: [], keyAssignments: {}, isLoading: false, error: null,

  fetchGroups: async () => {
    set({ isLoading: true });
    try {
      const groups = await groupService.getGroups();
      set({ groups, isLoading: false });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to load groups';
      set({ isLoading: false, error: message });
    }
  },

  createGroup: async (name) => {
    const group = await groupService.createGroup(name);
    set(s => ({ groups: [...s.groups, group] }));
    return group;
  },

  renameGroup: async (id, name) => {
    const updated = await groupService.renameGroup(id, name);
    set(s => ({ groups: s.groups.map(g => g.id === id ? updated : g) }));
  },

  deleteGroup: async (id) => {
    await groupService.deleteGroup(id);
    set(s => ({
      groups: s.groups.filter(g => g.id !== id),
      keyAssignments: Object.fromEntries(
        Object.entries(s.keyAssignments).map(([k, v]) => [k, v === id ? null : v])
      ),
    }));
  },

  assignKey: async (keyId, groupId) => {
    await assignKeyToGroup(keyId, groupId);
    set(s => ({ keyAssignments: { ...s.keyAssignments, [keyId]: groupId } }));
  },

  clearError: () => set({ error: null }),
}));
