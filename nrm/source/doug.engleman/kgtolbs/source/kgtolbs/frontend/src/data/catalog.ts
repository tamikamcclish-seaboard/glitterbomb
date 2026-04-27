// src/data/catalog.ts
// Pork loin item catalog with USDA-range pricing (USD per 100 lbs / cwt).
// Prices sourced from USDA AMS market report (ams_2498) — approx. Apr 2026.

import type { OrderItem } from '../types';

export const CATALOG: OrderItem[] = [
  { id: '80137', description: 'Boneless Pork Loin CC St-on VP',                 unitWeightKg: 3.20,  pricePerCwt: 168.00 },
  { id: '80138', description: 'Pork Bnls PK Ln CC 9/Up St-On',                  unitWeightKg: 4.10,  pricePerCwt: 173.00 },
  { id: '80139', description: 'Pork Bnls Loin CC STOn cd dt',                   unitWeightKg: 3.50,  pricePerCwt: 165.00 },
  { id: '80140', description: 'Pork Bnls Loin, Cap off Strap on, combo',        unitWeightKg: 22.50, pricePerCwt: 161.00 },
  { id: '80141', description: 'Pork Boneless Loin VP',                          unitWeightKg: 2.90,  pricePerCwt: 163.00 },
  { id: '80142', description: 'Pork Boneless Loin VP',                          unitWeightKg: 3.10,  pricePerCwt: 165.00 },
  { id: '80143', description: 'Boneless Pork Loin CC St-on VP',                 unitWeightKg: 3.40,  pricePerCwt: 168.00 },
  { id: '80144', description: 'Boneless Pork Loin CC St-on VP',                 unitWeightKg: 3.80,  pricePerCwt: 170.00 },
  { id: '80145', description: 'Boneless Loin, Strap On, CC (fresh)',            unitWeightKg: 3.00,  pricePerCwt: 167.00 },
  { id: '80146', description: 'Boneless Loin, Strap On, CC (frozen)',           unitWeightKg: 3.00,  pricePerCwt: 158.00 },
  { id: '80157', description: 'Bnls Loin Str-Off 8/up 1x5',                    unitWeightKg: 19.00, pricePerCwt: 162.00 },
];

export default CATALOG;
