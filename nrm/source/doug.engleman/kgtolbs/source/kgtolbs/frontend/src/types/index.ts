// src/types/index.ts
// Single source of truth for all shared TypeScript types

export type Precision = 4 | 6 | 'full';

export type OrderStatus = 'draft' | 'completed';

export interface OrderItem {
  id: string;
  description: string;
  unitWeightKg: number;
  /** Price in USD per 100 lbs (hundredweight) */
  pricePerCwt: number;
}

export interface OrderLine {
  item: OrderItem;
  qty: number;
}

export interface Order {
  id: string;
  customer: string;
  orderDate: string;
  lines: OrderLine[];
  precision: Precision;
  status: OrderStatus;
  createdAt: string;
}

export interface Customer {
  id: string;
  name: string;
  country: string;
  currency: string;
  inboundUom: string;
}

export interface AuditLogEntry {
  timestamp: string;
  eventType: 'conversion' | 'export' | 'edi' | 'error';
  itemId?: string;
  inputKg?: number;
  outputLbs?: number;
  precision: Precision;
  success: boolean;
  errorMessage?: string;
  detail?: string;
}
