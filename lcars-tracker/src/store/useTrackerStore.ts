import { useCallback, useEffect, useRef, useState } from 'react';
import type { Invoice, SOWRecord } from '../types';
import type { InvoiceFormPayload } from '../components/SOWDrawer/InvoiceForm';
import { clearState, loadState, saveState } from './trackerStorage';
import { SEED_RECORDS } from './seed';

// ─────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────

export interface TrackerStore {
  /** True after the initial localStorage load attempt has completed. */
  isLoaded: boolean;
  records: SOWRecord[];

  // ── Invoice mutators ────────────────────────────────────────
  addInvoice: (recordId: string, invoice: Invoice) => void;
  updateInvoice: (recordId: string, invoiceId: string, invoice: Invoice) => void;
  deleteInvoice: (recordId: string, invoiceId: string) => void;

  // ── SOW Record mutators ──────────────────────────────────────
  updateSOWRecord: (updated: SOWRecord) => void;
  addRecord: (record: SOWRecord) => void;
  deleteRecord: (recordId: string) => void;

  // ── Lifecycle helpers ────────────────────────────────────────
  /**
   * Overwrites localStorage and in-memory state with the built-in seed
   * dataset. Useful for first-run onboarding or demo resets.
   */
  resetToSeed: () => void;
  /**
   * Clears all persisted state from localStorage and resets to an empty
   * records array. Does NOT automatically seed.
   */
  clearAll: () => void;
}

// ─────────────────────────────────────────────────────────────
// ID generation
// ─────────────────────────────────────────────────────────────

function generateId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

// ─────────────────────────────────────────────────────────────
// Invoice builder
// ─────────────────────────────────────────────────────────────

// ─────────────────────────────────────────────────────────────
// Hook
// ─────────────────────────────────────────────────────────────

export function useTrackerStore(): TrackerStore {
  const [records, setRecords] = useState<SOWRecord[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);

  // Track whether the current records value was loaded from storage
  // (vs. seeded) to avoid a redundant duplicate write on first render.
  const skipNextSaveRef = useRef(false);

  // ── Initial load ─────────────────────────────────────────────
  useEffect(() => {
    const stored = loadState();
    if (stored) {
      skipNextSaveRef.current = true;
      setRecords(stored.projects); // PersistedState uses 'projects' but contains SOWRecord[]
    } else {
      // First run — seed automatically.
      skipNextSaveRef.current = false;
      setRecords(SEED_RECORDS);
    }
    setIsLoaded(true);
  }, []);

  // ── Auto-save on change ──────────────────────────────────────
  useEffect(() => {
    if (!isLoaded) return;
    if (skipNextSaveRef.current) {
      skipNextSaveRef.current = false;
      return;
    }
    saveState({ projects: records });
  }, [records, isLoaded]);

  // ── Invoice mutators ─────────────────────────────────────────

  const addInvoice = useCallback((recordId: string, invoice: Invoice) => {
    setRecords((prev) =>
      prev.map((r) =>
        r.id === recordId
          ? {
              ...r,
              invoices: [...r.invoices, invoice],
              lastUpdated: new Date().toISOString(),
            }
          : r,
      ),
    );
  }, []);

  const updateInvoice = useCallback(
    (recordId: string, invoiceId: string, invoice: Invoice) => {
      setRecords((prev) =>
        prev.map((r) =>
          r.id === recordId
            ? {
                ...r,
                invoices: r.invoices.map((inv) =>
                  inv.id === invoiceId ? invoice : inv,
                ),
                lastUpdated: new Date().toISOString(),
              }
            : r,
        ),
      );
    },
    [],
  );

  const deleteInvoice = useCallback((recordId: string, invoiceId: string) => {
    setRecords((prev) =>
      prev.map((r) =>
        r.id === recordId
          ? {
              ...r,
              invoices: r.invoices.filter((inv) => inv.id !== invoiceId),
              lastUpdated: new Date().toISOString(),
            }
          : r,
      ),
    );
  }, []);

  // ── SOW Record mutators ──────────────────────────────────────

  const updateSOWRecord = useCallback((updated: SOWRecord) => {
    setRecords((prev) =>
      prev.map((r) =>
        r.id === updated.id
          ? {
              ...updated,
              lastUpdated: new Date().toISOString(),
            }
          : r,
      ),
    );
  }, []);

  const addRecord = useCallback((record: SOWRecord) => {
    setRecords((prev) => [
      ...prev,
      {
        ...record,
        lastUpdated: new Date().toISOString(),
      },
    ]);
  }, []);

  const deleteRecord = useCallback((recordId: string) => {
    setRecords((prev) => prev.filter((r) => r.id !== recordId));
  }, []);

  // ── Lifecycle helpers ─────────────────────────────────────────

  const resetToSeed = useCallback(() => {
    clearState();
    skipNextSaveRef.current = false;
    setRecords([...SEED_RECORDS]);
  }, []);

  const clearAll = useCallback(() => {
    clearState();
    skipNextSaveRef.current = true;
    setRecords([]);
  }, []);

  return {
    isLoaded,
    records,
    addInvoice,
    updateInvoice,
    deleteInvoice,
    updateSOWRecord,
    addRecord,
    deleteRecord,
    resetToSeed,
    clearAll,
  };
}
