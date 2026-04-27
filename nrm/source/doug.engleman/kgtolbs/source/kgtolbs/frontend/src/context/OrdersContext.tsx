// src/context/OrdersContext.tsx
// Order store backed by localStorage — survives page refresh, tab close, and
// reopening the project in the browser on a future day.
// Falls back to SEED_ORDERS on first launch (no saved data).

import React, { createContext, useContext, useState } from 'react';
import type { Order, OrderLine, Precision } from '../types';
import { CATALOG } from '../data/catalog';

const LS_KEY = 'kgtolbs_orders';

// ─── helpers ─────────────────────────────────────────────────────────────────

function lines(...pairs: [string, number][]): OrderLine[] {
  return pairs.map(([id, qty]) => {
    const item = CATALOG.find(c => c.id === id)!;
    return { item, qty };
  });
}

function iso(y: number, m: number, d: number): string {
  return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

// ─── localStorage persistence ─────────────────────────────────────────────────

/** Persist the current orders array to localStorage. */
function save(orders: Order[]): void {
  try {
    localStorage.setItem(LS_KEY, JSON.stringify(orders));
  } catch {
    // Storage quota exceeded or private-browsing restriction — silently ignore.
  }
}

/**
 * Load orders from localStorage.
 * Returns null when no saved data exists so the caller can fall back to seeds.
 */
function load(): Order[] | null {
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (raw) return JSON.parse(raw) as Order[];
  } catch {
    // Corrupt data — clear it and start fresh.
    localStorage.removeItem(LS_KEY);
  }
  return null;
}

/**
 * Derive the next sequence number from the highest ORD-XXXX id in the list,
 * so new orders never collide with saved ones.
 */
function deriveSeq(orders: Order[]): number {
  if (orders.length === 0) return 1;
  const max = orders.reduce((m, o) => {
    const n = parseInt(o.id.replace('ORD-', ''), 10);
    return isNaN(n) ? m : Math.max(m, n);
  }, 0);
  return max + 1;
}

// ─── seed data ───────────────────────────────────────────────────────────────
// Orders are distributed across 3 customers, each using their fixed precision.
//   Northern Protein Inc.        → precision 4
//   Midwest Pork Collective      → precision 6
//   Heartland Food Distributors  → precision 'full'
// Each line qty chosen so that qty × unitWeightKg ≥ 1 000 kg per line.

const SEED_ORDERS: Order[] = [
  // ── ORD-0001  Northern Protein Inc. (precision 4) — DRAFT ──
  {
    id: 'ORD-0001',
    customer: 'Northern Protein Inc.',
    orderDate: iso(2026, 4, 10),
    lines: lines(['80137', 350], ['80141', 360], ['80145', 350]),
    precision: 4,
    status: 'draft',
    createdAt: iso(2026, 4, 10),
  },
  // ── ORD-0002  Northern Protein Inc. (precision 4) ──
  {
    id: 'ORD-0002',
    customer: 'Northern Protein Inc.',
    orderDate: iso(2026, 4, 8),
    lines: lines(['80138', 260], ['80139', 300], ['80143', 315], ['80144', 280], ['80157', 56]),
    precision: 4,
    status: 'completed',
    createdAt: iso(2026, 4, 8),
  },
  // ── ORD-0003  Northern Protein Inc. (precision 4) ──
  {
    id: 'ORD-0003',
    customer: 'Northern Protein Inc.',
    orderDate: iso(2026, 4, 5),
    lines: lines(['80137', 350], ['80142', 340], ['80145', 350], ['80146', 345]),
    precision: 4,
    status: 'completed',
    createdAt: iso(2026, 4, 5),
  },
  // ── ORD-0004  Midwest Pork Collective (precision 6) — DRAFT ──
  {
    id: 'ORD-0004',
    customer: 'Midwest Pork Collective',
    orderDate: iso(2026, 4, 9),
    lines: lines(['80140', 50], ['80146', 345]),
    precision: 6,
    status: 'draft',
    createdAt: iso(2026, 4, 9),
  },
  // ── ORD-0005  Midwest Pork Collective (precision 6) ──
  {
    id: 'ORD-0005',
    customer: 'Midwest Pork Collective',
    orderDate: iso(2026, 4, 7),
    lines: lines(['80139', 300], ['80141', 360], ['80144', 280]),
    precision: 6,
    status: 'completed',
    createdAt: iso(2026, 4, 7),
  },
  // ── ORD-0006  Midwest Pork Collective (precision 6) ──
  {
    id: 'ORD-0006',
    customer: 'Midwest Pork Collective',
    orderDate: iso(2026, 4, 3),
    lines: lines(['80140', 55]),
    precision: 6,
    status: 'completed',
    createdAt: iso(2026, 4, 3),
  },
  // ── ORD-0007  Heartland Food Distributors (precision full) — DRAFT ──
  {
    id: 'ORD-0007',
    customer: 'Heartland Food Distributors',
    orderDate: iso(2026, 4, 11),
    lines: lines(['80143', 315], ['80144', 280], ['80157', 56]),
    precision: 'full',
    status: 'draft',
    createdAt: iso(2026, 4, 11),
  },
  // ── ORD-0008  Heartland Food Distributors (precision full) ──
  {
    id: 'ORD-0008',
    customer: 'Heartland Food Distributors',
    orderDate: iso(2026, 4, 6),
    lines: lines(['80138', 260], ['80145', 350], ['80146', 345]),
    precision: 'full',
    status: 'completed',
    createdAt: iso(2026, 4, 6),
  },
  // ── ORD-0009  Heartland Food Distributors (precision full) ──
  {
    id: 'ORD-0009',
    customer: 'Heartland Food Distributors',
    orderDate: iso(2026, 4, 2),
    lines: lines(['80137', 350], ['80141', 360]),
    precision: 'full',
    status: 'completed',
    createdAt: iso(2026, 4, 2),
  },
];

// ─── context ─────────────────────────────────────────────────────────────────
// Module-level state — initialised once when the module is first imported.
// Uses saved localStorage data if present; otherwise seeds and saves defaults.
const _saved = load();
const _initial = _saved ?? SEED_ORDERS;
if (!_saved) save(_initial);
let _seq = deriveSeq(_initial);

function nextId(): string {
  return `ORD-${String(_seq++).padStart(4, '0')}`;
}

interface OrdersContextValue {
  orders: Order[];
  addOrder: (draft: Omit<Order, 'id' | 'createdAt'>) => Order;
  getOrder: (id: string) => Order | undefined;
  updateStatus: (id: string, status: Order['status']) => void;
  deleteOrder: (id: string) => void;
}

const OrdersContext = createContext<OrdersContextValue | undefined>(undefined);

export function OrdersProvider({ children }: { children: React.ReactNode }) {
  const [orders, setOrders] = useState<Order[]>(_initial);

  /** Wrapper: update state AND persist to localStorage atomically. */
  function persist(updater: (prev: Order[]) => Order[]): Order[] {
    let next: Order[] = [];
    setOrders(prev => {
      next = updater(prev);
      save(next);
      return next;
    });
    return next;
  }

  function addOrder(draft: Omit<Order, 'id' | 'createdAt'>): Order {
    const order: Order = {
      ...draft,
      id: nextId(),
      createdAt: new Date().toISOString().slice(0, 10),
    };
    persist(prev => [order, ...prev]);
    return order;
  }

  function getOrder(id: string): Order | undefined {
    return orders.find(o => o.id === id);
  }

  function updateStatus(id: string, status: Order['status']): void {
    persist(prev => prev.map(o => o.id === id ? { ...o, status } : o));
  }

  function deleteOrder(id: string): void {
    persist(prev => prev.filter(o => o.id !== id));
  }

  return (
    <OrdersContext.Provider value={{ orders, addOrder, getOrder, updateStatus, deleteOrder }}>
      {children}
    </OrdersContext.Provider>
  );
}

export function useOrders(): OrdersContextValue {
  const ctx = useContext(OrdersContext);
  if (!ctx) throw new Error('useOrders must be used within OrdersProvider');
  return ctx;
}

/** Derived helpers */
export function useCompletedOrders(): Order[] {
  return useOrders().orders.filter(o => o.status === 'completed');
}

export function useDraftOrders(): Order[] {
  return useOrders().orders.filter(o => o.status === 'draft');
}

/** Convenience: total KG and LBS for an order */
export function orderTotals(order: Order, _precision?: Precision): { totalKg: number; totalLbs: number } {
  const KG_TO_LBS = 2.20462262185;
  return {
    totalKg:  order.lines.reduce((s, l) => s + l.item.unitWeightKg * l.qty, 0),
    totalLbs: order.lines.reduce((s, l) => s + l.item.unitWeightKg * l.qty * KG_TO_LBS, 0),
  };
}

/** Total USD value of an order (uses pricePerCwt) */
export function orderValueUsd(order: Order): number {
  const KG_TO_LBS = 2.20462262185;
  return order.lines.reduce((s, l) => {
    const totalLbs = l.item.unitWeightKg * l.qty * KG_TO_LBS;
    return s + (totalLbs / 100) * l.item.pricePerCwt;
  }, 0);
}
