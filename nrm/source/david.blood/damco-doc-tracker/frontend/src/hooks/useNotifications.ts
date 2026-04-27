import { useState, useEffect, useCallback } from 'react';
import { getAgingNotifications } from '../services/notificationService';
import type { AgingNotification } from '../types/report';

export function useNotifications() {
  const [data, setData] = useState<AgingNotification | null>(null);
  const [loading, setLoading] = useState(true);
  const [dismissed, setDismissed] = useState(false);

  const fetch = useCallback(async () => {
    setLoading(true);
    try {
      const result = await getAgingNotifications();
      setData(result);
    } catch {
      // silent — notifications are non-critical
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetch();
  }, [fetch]);

  const dismiss = () => setDismissed(true);

  return {
    agingCount: data?.agingCount ?? 0,
    thresholdDays: data?.thresholdDays ?? 0,
    loading,
    dismissed,
    dismiss,
  };
}
