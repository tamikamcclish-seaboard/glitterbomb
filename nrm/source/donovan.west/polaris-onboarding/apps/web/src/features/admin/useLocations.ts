import { useState, useEffect, useCallback } from 'react';
import {
  getLocations,
  addLocation,
  removeLocation,
  LocationRecord,
} from '../../services/api.service';

export function useLocations() {
  const [locations, setLocations] = useState<LocationRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchLocations = useCallback(async () => {
    try {
      const data = await getLocations();
      setLocations(data);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load locations');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchLocations();
  }, [fetchLocations]);

  const handleAddLocation = async (name: string) => {
    const location = await addLocation(name);
    setLocations((prev) =>
      [...prev, location].sort((a, b) => a.name.localeCompare(b.name))
    );
  };

  const handleDeleteLocation = async (id: number) => {
    await removeLocation(id);
    setLocations((prev) => prev.filter((l) => l.id !== id));
  };

  return { locations, loading, error, handleAddLocation, handleDeleteLocation };
}
