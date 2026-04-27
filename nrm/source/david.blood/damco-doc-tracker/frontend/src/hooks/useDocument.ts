import { useState, useEffect, useCallback } from 'react';
import { getDocument } from '../services/documentService';
import type { DocumentDetail } from '../types/document';

export function useDocument(id: number) {
  const [document, setDocument] = useState<DocumentDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchDocument = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getDocument(id);
      setDocument(data);
    } catch {
      setError('Failed to load document.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchDocument();
  }, [fetchDocument]);

  return { document, loading, error, refetch: fetchDocument };
}
