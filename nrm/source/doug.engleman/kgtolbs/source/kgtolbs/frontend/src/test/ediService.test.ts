// src/test/ediService.test.ts
// Milestone 7 — Task 25: Tests for ediService.ts

import { describe, it, expect } from 'vitest';
import { generateEdi855, generateEdi810 } from '../services/ediService';
import CATALOG from '../data/catalog';
import type { OrderLine } from '../types';

const sampleLines: OrderLine[] = [
  { item: CATALOG.find(i => i.id === '80137')!, qty: 2 },
  { item: CATALOG.find(i => i.id === '80138')!, qty: 3 },
];

// ─── EDI 855 ────────────────────────────────────────────────────────────────

describe('generateEdi855', () => {
  it('returns an array of strings (segments)', () => {
    const segs = generateEdi855(sampleLines, 'full');
    expect(Array.isArray(segs)).toBe(true);
    expect(segs.length).toBeGreaterThan(0);
  });

  it('starts with an ISA segment', () => {
    const segs = generateEdi855(sampleLines, 'full');
    expect(segs[0]).toMatch(/^ISA\*/);
  });

  it('contains a GS segment', () => {
    const segs = generateEdi855(sampleLines, 'full');
    expect(segs.some(s => s.startsWith('GS*'))).toBe(true);
  });

  it('contains an ST*855 segment', () => {
    const segs = generateEdi855(sampleLines, 'full');
    expect(segs.some(s => s.startsWith('ST*855'))).toBe(true);
  });

  it('ends with IEA segment', () => {
    const segs = generateEdi855(sampleLines, 'full');
    expect(segs[segs.length - 1]).toMatch(/^IEA\*/);
  });

  it('contains MEA segment with LB qualifier for each line', () => {
    const segs = generateEdi855(sampleLines, 'full');
    const meaLb = segs.filter(s => s.startsWith('MEA*WT*G*') && s.endsWith('*LB'));
    expect(meaLb.length).toBe(sampleLines.length);
  });

  it('contains MEA segment with KG qualifier for each line (SPEC F17)', () => {
    const segs = generateEdi855(sampleLines, 'full');
    const meaKg = segs.filter(s => s.startsWith('MEA*WT*G*') && s.endsWith('*KG'));
    expect(meaKg.length).toBe(sampleLines.length);
  });

  it('applies 4dp precision to LB MEA values', () => {
    const segs = generateEdi855(sampleLines, 4);
    const meaLb = segs.filter(s => s.startsWith('MEA*WT*G*') && s.endsWith('*LB'));
    meaLb.forEach(seg => {
      const value = seg.split('*')[3];
      const decimals = value.split('.')[1];
      expect(decimals).toHaveLength(4);
    });
  });

  it('applies 6dp precision to LB MEA values', () => {
    const segs = generateEdi855(sampleLines, 6);
    const meaLb = segs.filter(s => s.startsWith('MEA*WT*G*') && s.endsWith('*LB'));
    meaLb.forEach(seg => {
      const value = seg.split('*')[3];
      const decimals = value.split('.')[1];
      expect(decimals).toHaveLength(6);
    });
  });

  it('contains PO1 line for each order line', () => {
    const segs = generateEdi855(sampleLines, 'full');
    const po1 = segs.filter(s => s.startsWith('PO1*'));
    expect(po1.length).toBe(sampleLines.length);
  });

  it('contains item 80137 in a PO1 segment', () => {
    const segs = generateEdi855(sampleLines, 'full');
    expect(segs.some(s => s.startsWith('PO1*') && s.includes('80137'))).toBe(true);
  });

  it('contains Northern Protein in N1 segment', () => {
    const segs = generateEdi855(sampleLines, 'full');
    expect(segs.some(s => s.includes('Northern Protein'))).toBe(true);
  });

  it('contains SE segment', () => {
    const segs = generateEdi855(sampleLines, 'full');
    expect(segs.some(s => s.startsWith('SE*'))).toBe(true);
  });

  it('returns empty-ish envelope when no lines passed', () => {
    const segs = generateEdi855([], 'full');
    expect(segs.some(s => s.startsWith('ISA*'))).toBe(true);
    const po1 = segs.filter(s => s.startsWith('PO1*'));
    expect(po1.length).toBe(0);
  });
});

// ─── EDI 810 ────────────────────────────────────────────────────────────────

describe('generateEdi810', () => {
  it('returns an array of strings', () => {
    const segs = generateEdi810(sampleLines, 'full');
    expect(Array.isArray(segs)).toBe(true);
    expect(segs.length).toBeGreaterThan(0);
  });

  it('contains ST*810 segment', () => {
    const segs = generateEdi810(sampleLines, 'full');
    expect(segs.some(s => s.startsWith('ST*810'))).toBe(true);
  });

  it('contains BIG segment (invoice header)', () => {
    const segs = generateEdi810(sampleLines, 'full');
    expect(segs.some(s => s.startsWith('BIG*'))).toBe(true);
  });

  it('contains MEA with LB per line', () => {
    const segs = generateEdi810(sampleLines, 'full');
    const meaLb = segs.filter(s => s.startsWith('MEA*WT*G*') && s.endsWith('*LB'));
    expect(meaLb.length).toBe(sampleLines.length);
  });

  it('contains MEA with KG per line (customer-facing per SPEC F17)', () => {
    const segs = generateEdi810(sampleLines, 'full');
    const meaKg = segs.filter(s => s.startsWith('MEA*WT*G*') && s.endsWith('*KG'));
    expect(meaKg.length).toBe(sampleLines.length);
  });

  it('ends with IEA', () => {
    const segs = generateEdi810(sampleLines, 'full');
    expect(segs[segs.length - 1]).toMatch(/^IEA\*/);
  });

  it('contains IT1 segment for each line', () => {
    const segs = generateEdi810(sampleLines, 'full');
    const it1 = segs.filter(s => s.startsWith('IT1*'));
    expect(it1.length).toBe(sampleLines.length);
  });
});
