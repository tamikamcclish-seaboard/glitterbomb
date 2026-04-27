import type { Receipt } from '../types/expenseReport';

const DB_NAME = 'ExpenseReceiptsDB';
const DB_VERSION = 1;
const STORE_ACTIVE = 'receipts';
const STORE_ARCHIVE = 'archivedReceipts';
const ARCHIVE_DAYS = 30;

/* ------------------------------------------------------------------ */
/*  Open / upgrade IndexedDB                                          */
/* ------------------------------------------------------------------ */
function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_ACTIVE)) {
        db.createObjectStore(STORE_ACTIVE, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_ARCHIVE)) {
        db.createObjectStore(STORE_ARCHIVE, { keyPath: 'id' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

/* ------------------------------------------------------------------ */
/*  CRUD helpers                                                       */
/* ------------------------------------------------------------------ */
function txPut(db: IDBDatabase, store: string, value: Receipt): Promise<void> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(store, 'readwrite');
    tx.objectStore(store).put(value);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

function txDelete(db: IDBDatabase, store: string, key: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(store, 'readwrite');
    tx.objectStore(store).delete(key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

function txGetAll(db: IDBDatabase, store: string): Promise<Receipt[]> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(store, 'readonly');
    const req = tx.objectStore(store).getAll();
    req.onsuccess = () => resolve(req.result as Receipt[]);
    req.onerror = () => reject(req.error);
  });
}

/* ------------------------------------------------------------------ */
/*  Public API                                                         */
/* ------------------------------------------------------------------ */

/** Save a receipt to the active store */
export async function saveReceipt(receipt: Receipt): Promise<void> {
  const db = await openDB();
  await txPut(db, STORE_ACTIVE, receipt);
  db.close();
}

/** Remove a receipt from the active store */
export async function deleteReceipt(id: string): Promise<void> {
  const db = await openDB();
  await txDelete(db, STORE_ACTIVE, id);
  db.close();
}

/** Get all active (non-archived) receipts */
export async function getActiveReceipts(): Promise<Receipt[]> {
  const db = await openDB();
  const all = await txGetAll(db, STORE_ACTIVE);
  db.close();
  return all.filter((r) => !r.archived);
}

/** Get all archived receipts */
export async function getArchivedReceipts(): Promise<Receipt[]> {
  const db = await openDB();
  const all = await txGetAll(db, STORE_ARCHIVE);
  db.close();
  return all;
}

/**
 * Archive receipts older than 30 days.
 * Moves them from the active store to the archive store.
 */
export async function archiveExpiredReceipts(): Promise<number> {
  const db = await openDB();
  const all = await txGetAll(db, STORE_ACTIVE);
  const now = new Date();
  let count = 0;

  for (const receipt of all) {
    if (new Date(receipt.archiveAfter) <= now) {
      const archived: Receipt = { ...receipt, archived: true };
      await txPut(db, STORE_ARCHIVE, archived);
      await txDelete(db, STORE_ACTIVE, receipt.id);
      count++;
    }
  }

  db.close();
  return count;
}

/** Manually archive a single receipt (move from active → archive store) */
export async function archiveReceipt(id: string): Promise<void> {
  const db = await openDB();
  const all = await txGetAll(db, STORE_ACTIVE);
  const receipt = all.find((r) => r.id === id);
  if (receipt) {
    const archived: Receipt = { ...receipt, archived: true };
    await txPut(db, STORE_ARCHIVE, archived);
    await txDelete(db, STORE_ACTIVE, id);
  }
  db.close();
}

/** Create the archiveAfter date (30 days from now) */
export function computeArchiveDate(): string {
  const d = new Date();
  d.setDate(d.getDate() + ARCHIVE_DAYS);
  return d.toISOString();
}

/** Generate a unique receipt ID */
export function generateReceiptId(): string {
  return `rcpt_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}
