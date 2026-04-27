import { useState, useEffect, useCallback } from 'react';
import type { SecurityGroup } from '@polaris-onboarding/shared';
import {
  getSecurityGroups,
  createSecurityGroup,
  deleteSecurityGroup,
  addApprover,
  removeApprover,
} from '../../services/api.service';

export function useSecurityGroups() {
  const [groups, setGroups] = useState<SecurityGroup[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function load() {
      try {
        const data = await getSecurityGroups();
        setGroups(data);
        setError(null);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load groups');
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  const handleAddGroup = useCallback(
    async (domainId: number, name: string) => {
      const created = await createSecurityGroup(domainId, name);
      setGroups((prev) => [...prev, created]);
    },
    []
  );

  const handleDeleteGroup = useCallback(
    async (id: number) => {
      await deleteSecurityGroup(id);
      setGroups((prev) => prev.filter((g) => g.id !== id));
    },
    []
  );

  const handleAddApprover = useCallback(
    async (groupId: number, email: string) => {
      const newApprover = await addApprover(groupId, email);
      setGroups((prev) =>
        prev.map((g) =>
          g.id === groupId
            ? { ...g, approvers: [...g.approvers, newApprover] }
            : g
        )
      );
    },
    []
  );

  const handleRemoveApprover = useCallback(
    async (groupId: number, approverId: number) => {
      await removeApprover(groupId, approverId);
      setGroups((prev) =>
        prev.map((g) =>
          g.id === groupId
            ? { ...g, approvers: g.approvers.filter((a) => a.id !== approverId) }
            : g
        )
      );
    },
    []
  );

  return {
    groups,
    loading,
    error,
    handleAddGroup,
    handleDeleteGroup,
    handleAddApprover,
    handleRemoveApprover,
  };
}
