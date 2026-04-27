// src/data/customers.ts
// Customer reference data.
// Each customer has a preferred precision that is used consistently across all their orders.

import type { Customer } from '../types';
import type { Precision } from '../types';

export interface CustomerWithPrecision extends Customer {
  /** Default conversion precision for this customer's orders */
  defaultPrecision: Precision;
}

export const CUSTOMERS: CustomerWithPrecision[] = [
  {
    id: 'NPI001',
    name: 'Northern Protein Inc.',
    country: 'US',
    currency: 'USD',
    inboundUom: 'KG',
    defaultPrecision: 4,
  },
  {
    id: 'MPC002',
    name: 'Midwest Pork Collective',
    country: 'US',
    currency: 'USD',
    inboundUom: 'KG',
    defaultPrecision: 6,
  },
  {
    id: 'HFD003',
    name: 'Heartland Food Distributors',
    country: 'US',
    currency: 'USD',
    inboundUom: 'KG',
    defaultPrecision: 'full',
  },
];

export const DEFAULT_CUSTOMER = CUSTOMERS[0];

export default CUSTOMERS;
