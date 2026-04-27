// src/services/ediImportService.ts
// Parses an X12 EDI 850 Purchase Order file into structured order line data.
// Supports ~ or newline segment terminators, and VC / BP / IN / PI item qualifiers.

export interface EdiPoLine {
  itemId: string;
  qty: number;
}

export interface EdiPoImportResult {
  poNumber: string;
  poDate: string; // YYYY-MM-DD, empty if not found
  lines: EdiPoLine[];
  skipped: string[]; // item IDs present in file but not in catalog
  warnings: string[];
}

function splitSegments(raw: string): string[] {
  const trimmed = raw.trim();
  // X12 standard uses ~ as segment terminator; also support plain newlines
  if (trimmed.includes('~')) {
    return trimmed.split('~').map(s => s.trim()).filter(Boolean);
  }
  return trimmed.split('\n').map(s => s.trim()).filter(Boolean);
}

function parseDate(raw: string): string {
  // YYYYMMDD → YYYY-MM-DD
  const d = raw.replace(/\D/g, '');
  if (d.length === 8) return `${d.slice(0, 4)}-${d.slice(4, 6)}-${d.slice(6, 8)}`;
  return '';
}

const ITEM_QUALIFIERS = new Set(['VC', 'BP', 'IN', 'PI']);

/**
 * Parse raw EDI 850 text into order line data.
 * @param raw      - raw file content as a string
 * @param validIds - set of known catalog item IDs to validate against
 */
export function parseEdi850(raw: string, validIds: string[]): EdiPoImportResult {
  const validSet = new Set(validIds);
  const segments = splitSegments(raw);
  const result: EdiPoImportResult = {
    poNumber: '',
    poDate: '',
    lines: [],
    skipped: [],
    warnings: [],
  };

  let foundSt850 = false;

  for (const seg of segments) {
    const els = seg.split('*');
    const tag = els[0];

    if (tag === 'ST') {
      if (els[1] === '850') {
        foundSt850 = true;
      } else {
        result.warnings.push(`Expected ST*850 but found ST*${els[1]}. File may not be a Purchase Order.`);
      }
    }

    if (tag === 'BEG') {
      // BEG*{purpose}*{type}*{poNumber}*{releaseNum}*{date}
      result.poNumber = els[3]?.trim() ?? '';
      const rawDate = els[5]?.trim() ?? '';
      result.poDate = rawDate ? parseDate(rawDate) : '';
    }

    if (tag === 'PO1') {
      // PO1*{lineNum}*{qty}*{uom}*{price}*{priceBasis}*{qual1}*{val1}*{qual2}*{val2}...
      const qty = parseInt(els[2], 10);
      if (!qty || qty <= 0) {
        result.warnings.push(`Skipped PO1 line — invalid quantity "${els[2] ?? ''}".`);
        continue;
      }

      // Scan for a recognized item qualifier (VC, BP, IN, PI) in the qualifier/value pairs.
      // Start at index 4 because optional price/priceBasis fields may be omitted (e.g. "**")
      // which shifts qualifiers one position earlier than the nominal index 6.
      let itemId = '';
      for (let i = 4; i < els.length - 1; i++) {
        if (ITEM_QUALIFIERS.has(els[i])) {
          itemId = els[i + 1].trim();
          break;
        }
      }

      if (!itemId) {
        result.warnings.push(`Skipped PO1 line — no supported item qualifier (VC/BP/IN/PI) found.`);
        continue;
      }

      if (!validSet.has(itemId)) {
        if (!result.skipped.includes(itemId)) result.skipped.push(itemId);
        continue;
      }

      // Merge duplicates
      const existing = result.lines.find(l => l.itemId === itemId);
      if (existing) {
        existing.qty += qty;
      } else {
        result.lines.push({ itemId, qty });
      }
    }
  }

  if (!foundSt850) {
    result.warnings.push('No ST*850 segment found. Confirm this is an EDI 850 Purchase Order file.');
  }

  return result;
}
