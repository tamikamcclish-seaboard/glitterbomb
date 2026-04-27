import { useState, useEffect, useCallback } from 'react';
import {
  getAllowedUsers,
  addAllowedUser,
  removeAllowedUser,
  AllowedUserRecord,
} from '../../services/api.service';

export function useAllowedUsers() {
  const [users, setUsers] = useState<AllowedUserRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchUsers = useCallback(async () => {
    try {
      const data = await getAllowedUsers();
      setUsers(data);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load allowed users');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  const handleAddUser = async (email: string, name: string) => {
    const user = await addAllowedUser(email, name);
    setUsers((prev) => [...prev, user].sort((a, b) => a.email.localeCompare(b.email)));
  };

  const handleDeleteUser = async (id: number) => {
    await removeAllowedUser(id);
    setUsers((prev) => prev.filter((u) => u.id !== id));
  };

  return { users, loading, error, handleAddUser, handleDeleteUser };
}
