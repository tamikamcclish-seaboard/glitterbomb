import { useState, useEffect, useCallback } from 'react';
import apiClient from '../apiClient';
import type { SystemSettings, EmailSettings } from '../../types';

// ── System Settings ──

interface UseSystemSettingsResult {
  data: SystemSettings | null;
  isLoading: boolean;
  error: string | null;
  refetch: () => void;
}

export function useSystemSettings(): UseSystemSettingsResult {
  const [data, setData] = useState<SystemSettings | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetch = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await apiClient.get<SystemSettings>('/api/settings');
      setData(response.data);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Failed to load system settings';
      setError(message);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetch();
  }, [fetch]);

  return { data, isLoading, error, refetch: fetch };
}

// ── Update System Settings ──

interface UseUpdateSystemSettingsResult {
  mutate: (input: SystemSettings) => Promise<SystemSettings>;
  isLoading: boolean;
  error: string | null;
}

export function useUpdateSystemSettings(): UseUpdateSystemSettingsResult {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const mutate = useCallback(async (input: SystemSettings) => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await apiClient.put<SystemSettings>(
        '/api/settings',
        input,
      );
      return response.data;
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Failed to update system settings';
      setError(message);
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, []);

  return { mutate, isLoading, error };
}

// ── Email Settings ──

interface UseEmailSettingsResult {
  data: EmailSettings | null;
  isLoading: boolean;
  error: string | null;
  refetch: () => void;
}

export function useEmailSettings(): UseEmailSettingsResult {
  const [data, setData] = useState<EmailSettings | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetch = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await apiClient.get<EmailSettings>(
        '/api/settings/email',
      );
      setData(response.data);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Failed to load email settings';
      setError(message);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetch();
  }, [fetch]);

  return { data, isLoading, error, refetch: fetch };
}

// ── Update Email Settings ──

interface UseUpdateEmailSettingsResult {
  mutate: (input: EmailSettings) => Promise<EmailSettings>;
  isLoading: boolean;
  error: string | null;
}

export function useUpdateEmailSettings(): UseUpdateEmailSettingsResult {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const mutate = useCallback(async (input: EmailSettings) => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await apiClient.put<EmailSettings>(
        '/api/settings/email',
        input,
      );
      return response.data;
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : 'Failed to update email settings';
      setError(message);
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, []);

  return { mutate, isLoading, error };
}
