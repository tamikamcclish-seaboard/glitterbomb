import { useState, useEffect, useCallback } from 'react';
import { getDocuments } from '../services/documentService';
import type { DocumentListItem } from '../types/document';

interface UseDocumentsOptions {
  status?: string;
  type?: string;
  sort?: string;
  order?: string;
}

export function useDocuments(options: UseDocumentsOptions = {}) {
  const [documents, setDocuments] = useState<DocumentListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchDocuments = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getDocuments({
        status: options.status || undefined,
        type: options.type || undefined,
        sort: options.sort || undefined,
        order: options.order || undefined,
      });
      setDocuments(data);
    } catch {
      setError('Failed to load documents.');
    } finally {
      setLoading(false);
    }
  }, [options.status, options.type, options.sort, options.order]);

  useEffect(() => {
    fetchDocuments();
  }, [fetchDocuments]);

  return { documents, loading, error, refetch: fetchDocuments };
}
