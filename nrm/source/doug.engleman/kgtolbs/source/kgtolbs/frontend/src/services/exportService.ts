// src/services/exportService.ts
// Generates Excel, Word, and PDF exports per SPEC F11–F14.
// All exports use the active precision and contain both KG and LBS columns.
// Libraries are dynamically imported to defer load cost until first use.

import type { OrderLine, Precision } from '../types';
import { convertKgToLbs, formatLbs, formatKg, precisionLabel } from '../utils/conversionEngine';
import { logExport } from './auditService';

const CUSTOMER = 'Northern Protein Inc.';
const TODAY = new Date().toLocaleDateString('en-CA'); // YYYY-MM-DD

function buildRows(lines: OrderLine[], precision: Precision) {
  return lines.map(l => ({
    itemId:      l.item.id,
    description: l.item.description,
    qty:         l.qty,
    unitKg:      formatKg(l.item.unitWeightKg),
    unitLbs:     formatLbs(convertKgToLbs(l.item.unitWeightKg), precision),
    extKg:       formatKg(l.item.unitWeightKg * l.qty),
    extLbs:      formatLbs(convertKgToLbs(l.item.unitWeightKg) * l.qty, precision),
  }));
}

// ─── EXCEL ───────────────────────────────────────────────────────────────────

export async function exportToExcel(lines: OrderLine[], precision: Precision): Promise<void> {
  try {
    const [XLSX, { saveAs }] = await Promise.all([
      import('xlsx'),
      import('file-saver'),
    ]);
    const rows = buildRows(lines, precision);
    const wsData = [
      ['KG→LBS ORDER EXPORT'],
      [`Customer: ${CUSTOMER}`, '', '', '', '', '', `Precision: ${precisionLabel(precision)}`],
      [`Date: ${TODAY}`, '', '', '', '', '', `Factor: 1 kg = 2.20462262185 lbs`],
      [],
      ['Item #', 'Description', 'Qty', 'Unit KG', 'Unit LBS', 'Ext. KG', 'Ext. LBS'],
      ...rows.map(r => [r.itemId, r.description, r.qty, r.unitKg, r.unitLbs, r.extKg, r.extLbs]),
    ];
    const ws = XLSX.utils.aoa_to_sheet(wsData);
    ws['!cols'] = [
      { wch: 10 }, { wch: 38 }, { wch: 6 },
      { wch: 14 }, { wch: 16 }, { wch: 14 }, { wch: 16 },
    ];
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Order');
    const buf = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
    saveAs.saveAs(new Blob([buf], { type: 'application/octet-stream' }), `order-export-${TODAY}.xlsx`);
    logExport('xlsx', precision, true);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    logExport('xlsx', precision, false, msg);
    throw err;
  }
}

// ─── WORD ────────────────────────────────────────────────────────────────────

export async function exportToWord(lines: OrderLine[], precision: Precision): Promise<void> {
  try {
    const [{ Document, Paragraph, Table, TableRow, TableCell, TextRun, WidthType, HeadingLevel, BorderStyle }, { saveAs }] = await Promise.all([
      import('docx'),
      import('file-saver'),
    ]);

    const rows = buildRows(lines, precision);
    const headerCells = (texts: string[]) =>
      texts.map(t => new TableCell({
        children: [new Paragraph({ children: [new TextRun({ text: t, bold: true, size: 18 })] })],
        borders: { bottom: { style: BorderStyle.SINGLE, size: 1 } },
      }));
    const dataCells = (texts: string[]) =>
      texts.map(t => new TableCell({
        children: [new Paragraph({ children: [new TextRun({ text: t, size: 18 })] })],
      }));

    const table = new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      rows: [
        new TableRow({ children: headerCells(['Item #', 'Description', 'Qty', 'Unit KG', 'Unit LBS', 'Ext. KG', 'Ext. LBS']), tableHeader: true }),
        ...rows.map(r => new TableRow({ children: dataCells([r.itemId, r.description, String(r.qty), r.unitKg, r.unitLbs, r.extKg, r.extLbs]) })),
      ],
    });

    const doc = new Document({
      sections: [{
        children: [
          new Paragraph({ text: 'KG → LBS Order Document', heading: HeadingLevel.HEADING_1 }),
          new Paragraph({ children: [new TextRun({ text: `Customer: ${CUSTOMER}`, bold: true })] }),
          new Paragraph({ children: [new TextRun({ text: `Date: ${TODAY}  |  Precision: ${precisionLabel(precision)}` })] }),
          new Paragraph({ children: [new TextRun({ text: `Conversion Factor: 1 kg = 2.20462262185 lbs`, italics: true, size: 18 })] }),
          new Paragraph({ text: '' }),
          table,
        ],
      }],
    });

    const { Packer } = await import('docx');
    const blob = await Packer.toBlob(doc);
    saveAs.saveAs(blob, `order-export-${TODAY}.docx`);
    logExport('docx', precision, true);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    logExport('docx', precision, false, msg);
    throw err;
  }
}

// ─── PDF ─────────────────────────────────────────────────────────────────────

export async function exportToPdf(lines: OrderLine[], precision: Precision): Promise<void> {
  try {
    const { default: jsPDF } = await import('jspdf');
    const { default: autoTable } = await import('jspdf-autotable');
    const rows = buildRows(lines, precision);

    const doc = new jsPDF({ orientation: 'landscape' });
    doc.setFontSize(16);
    doc.setTextColor(2, 81, 155);
    doc.text('KG → LBS Order Document', 14, 18);
    doc.setFontSize(10);
    doc.setTextColor(80, 80, 80);
    doc.text(`Customer: ${CUSTOMER}   |   Date: ${TODAY}   |   Precision: ${precisionLabel(precision)}`, 14, 26);
    doc.text('Conversion Factor: 1 kg = 2.20462262185 lbs', 14, 32);

    autoTable(doc, {
      startY: 38,
      head: [['Item #', 'Description', 'Qty', 'Unit KG', 'Unit LBS', 'Ext. KG', 'Ext. LBS']],
      body: rows.map(r => [r.itemId, r.description, r.qty, r.unitKg, r.unitLbs, r.extKg, r.extLbs]),
      headStyles: { fillColor: [2, 81, 155], textColor: 255, fontStyle: 'bold' },
      alternateRowStyles: { fillColor: [240, 245, 255] },
    });

    doc.save(`order-export-${TODAY}.pdf`);
    logExport('pdf', precision, true);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    logExport('pdf', precision, false, msg);
    throw err;
  }
}
