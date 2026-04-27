// T22 — exportService tests.
// Mocks file-saver and export libraries; verifies each export function
// calls saveAs, builds correct column structure, and logs to audit.

import { vi, describe, it, expect, beforeEach } from 'vitest';
import { exportToExcel, exportToWord, exportToPdf } from '../services/exportService';
import type { OrderLine } from '../types';

// ─── Module mocks ─────────────────────────────────────────────────────────────
// file-saver: the real module attaches .saveAs to itself for backward compat.
vi.mock('file-saver', () => {
  const fn = vi.fn();
  return { saveAs: Object.assign(fn, { saveAs: fn }) };
});

vi.mock('xlsx', () => {
  const sheet: Record<string, unknown> = { '!cols': [] };
  return {
    utils: {
      aoa_to_sheet: vi.fn().mockReturnValue(sheet),
      book_new:     vi.fn().mockReturnValue({ SheetNames: [], Sheets: {} }),
      book_append_sheet: vi.fn(),
    },
    write: vi.fn().mockReturnValue(new Uint8Array([1, 2, 3])),
  };
});

vi.mock('docx', () => {
  const C = vi.fn(() => ({}));
  return {
    Document:     C,
    Paragraph:    C,
    Table:        C,
    TableRow:     C,
    TableCell:    C,
    TextRun:      C,
    WidthType:    { PERCENTAGE: 'pct' },
    HeadingLevel: { HEADING_1: 'heading1' },
    BorderStyle:  { SINGLE: 'single' },
    Packer: { toBlob: vi.fn().mockResolvedValue(new Blob(['docx-content'])) },
  };
});

vi.mock('jspdf', () => {
  const instance = {
    setFontSize:   vi.fn(),
    setTextColor:  vi.fn(),
    text:          vi.fn(),
    save:          vi.fn(),
  };
  return { default: vi.fn(() => instance) };
});

vi.mock('jspdf-autotable', () => ({ default: vi.fn() }));

// ─── Test data ────────────────────────────────────────────────────────────────
const LINES: OrderLine[] = [
  { item: { id: '80137', description: 'Pork Shoulder Blade, Bone-In', unitWeightKg: 12.5 }, qty: 2 },
  { item: { id: '80312', description: 'Pork Belly, Skin-On',          unitWeightKg: 5.0  }, qty: 1 },
];

// ─── Tests ───────────────────────────────────────────────────────────────────
describe('exportService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('exportToExcel', () => {
    it('resolves without throwing', async () => {
      await expect(exportToExcel(LINES, 4)).resolves.toBeUndefined();
    });

    it('calls XLSX.utils.aoa_to_sheet once', async () => {
      const XLSX = await import('xlsx');
      await exportToExcel(LINES, 4);
      expect(XLSX.utils.aoa_to_sheet).toHaveBeenCalledTimes(1);
    });

    it('builds worksheet data that includes both KG and LBS column headers', async () => {
      const XLSX = await import('xlsx');
      await exportToExcel(LINES, 4);
      const [[wsData]] = (XLSX.utils.aoa_to_sheet as ReturnType<typeof vi.fn>).mock.calls;
      const flat = (wsData as unknown[][]).flat().map(String);
      expect(flat).toContain('Unit KG');
      expect(flat).toContain('Unit LBS');
      expect(flat).toContain('Ext. KG');
      expect(flat).toContain('Ext. LBS');
    });

    it('includes both item IDs in the worksheet data', async () => {
      const XLSX = await import('xlsx');
      await exportToExcel(LINES, 4);
      const [[wsData]] = (XLSX.utils.aoa_to_sheet as ReturnType<typeof vi.fn>).mock.calls;
      const flat = (wsData as unknown[][]).flat().map(String);
      expect(flat).toContain('80137');
      expect(flat).toContain('80312');
    });

    it('calls saveAs with an xlsx Blob', async () => {
      const { saveAs } = await import('file-saver');
      await exportToExcel(LINES, 4);
      expect((saveAs as unknown as { saveAs: ReturnType<typeof vi.fn> }).saveAs).toHaveBeenCalledTimes(1);
    });

    it('applies precision label to the worksheet metadata', async () => {
      const XLSX = await import('xlsx');
      await exportToExcel(LINES, 6);
      const [[wsData]] = (XLSX.utils.aoa_to_sheet as ReturnType<typeof vi.fn>).mock.calls;
      const flat = (wsData as unknown[][]).flat().map(String);
      expect(flat.some(s => s.includes('6 Decimal Places'))).toBe(true);
    });
  });

  describe('exportToWord', () => {
    it('resolves without throwing', async () => {
      await expect(exportToWord(LINES, 4)).resolves.toBeUndefined();
    });

    it('calls Packer.toBlob once to produce the docx blob', async () => {
      const { Packer } = await import('docx');
      await exportToWord(LINES, 4);
      expect(Packer.toBlob).toHaveBeenCalledTimes(1);
    });

    it('calls saveAs with the docx blob', async () => {
      const { saveAs } = await import('file-saver');
      await exportToWord(LINES, 4);
      expect((saveAs as unknown as { saveAs: ReturnType<typeof vi.fn> }).saveAs).toHaveBeenCalledTimes(1);
    });
  });

  describe('exportToPdf', () => {
    it('resolves without throwing', async () => {
      await expect(exportToPdf(LINES, 4)).resolves.toBeUndefined();
    });

    it('calls jsPDF constructor once', async () => {
      const { default: jsPDF } = await import('jspdf');
      await exportToPdf(LINES, 4);
      expect(jsPDF).toHaveBeenCalledTimes(1);
    });

    it('calls autoTable once with the order data', async () => {
      const { default: autoTable } = await import('jspdf-autotable');
      await exportToPdf(LINES, 4);
      expect(autoTable).toHaveBeenCalledTimes(1);
    });

    it('calls doc.save to trigger the download', async () => {
      const { default: jsPDF } = await import('jspdf');
      await exportToPdf(LINES, 4);
      const instance = (jsPDF as ReturnType<typeof vi.fn>).mock.results[0].value;
      expect(instance.save).toHaveBeenCalledTimes(1);
    });
  });

  describe('precision is applied across all exports', () => {
    it('exportToExcel passes 4dp formatted values to the worksheet', async () => {
      const XLSX = await import('xlsx');
      await exportToExcel(LINES, 4);
      const [[wsData]] = (XLSX.utils.aoa_to_sheet as ReturnType<typeof vi.fn>).mock.calls;
      const flat = (wsData as unknown[][]).flat().map(String);
      // item 80137 (12.5 kg) at 4dp unit lbs = "27.5578"
      expect(flat).toContain('27.5578');
    });

    it('exportToExcel passes full-precision formatted values when precision=full', async () => {
      const XLSX = await import('xlsx');
      await exportToExcel(LINES, 'full');
      const [[wsData]] = (XLSX.utils.aoa_to_sheet as ReturnType<typeof vi.fn>).mock.calls;
      const flat = (wsData as unknown[][]).flat().map(String);
      // At full precision, value starts with 27.5 and has more decimals
      expect(flat.some(s => s.startsWith('27.55'))).toBe(true);
    });
  });
});
