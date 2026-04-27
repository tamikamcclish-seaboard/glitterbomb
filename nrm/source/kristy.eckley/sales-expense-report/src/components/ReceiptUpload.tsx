import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Checkbox,
  Chip,
  Collapse,
  FormControl,
  IconButton,
  InputLabel,
  LinearProgress,
  MenuItem,
  Paper,
  Select,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Tooltip,
  Typography,
  alpha,
} from '@mui/material';
import CloudUploadIcon from '@mui/icons-material/CloudUpload';
import DeleteIcon from '@mui/icons-material/Delete';
import VisibilityIcon from '@mui/icons-material/Visibility';
import ArchiveIcon from '@mui/icons-material/Archive';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import ExpandLessIcon from '@mui/icons-material/ExpandLess';
import DescriptionIcon from '@mui/icons-material/Description';
import SendIcon from '@mui/icons-material/Send';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import FilterListIcon from '@mui/icons-material/FilterList';
import ClearIcon from '@mui/icons-material/Clear';
import Tesseract from 'tesseract.js';
import { getDocument, GlobalWorkerOptions } from 'pdfjs-dist';

import type { Receipt } from '../types/expenseReport';
import {
  saveReceipt,
  deleteReceipt,
  archiveReceipt,
  getActiveReceipts,
  getArchivedReceipts,
  archiveExpiredReceipts,
  computeArchiveDate,
  generateReceiptId,
} from '../utils/receiptStorage';
import { PRIMARY } from '../theme/seaboardTheme';

/* ------------------------------------------------------------------ */
/*  Constants                                                          */
/* ------------------------------------------------------------------ */
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];
const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10 MB

const EXPENSE_CATEGORIES = [
  'Breakfast',
  'Lunch',
  'Dinner',
  'Group Food & Beverage',
  'Entertainment',
  'Lodging',
  'Airfare / Local Transport',
  'Car Rental / Gas / Parking',
  'Travel Misc',
  'Nontravel',
  'Other',
] as const;

/* ------------------------------------------------------------------ */
/*  PDF helpers                                                        */
/* ------------------------------------------------------------------ */

let pdfWorkerConfigured = false;

/** Extract text directly from the PDF text layer (fast, works for digital PDFs). */
async function extractPdfText(arrayBuffer: ArrayBuffer): Promise<string> {
  try {
    if (!pdfWorkerConfigured) {
      GlobalWorkerOptions.workerSrc = `https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/pdf.worker.min.mjs`;
      pdfWorkerConfigured = true;
    }
    const pdf = await getDocument({ data: arrayBuffer }).promise;
    const textParts: string[] = [];
    // Read up to first 3 pages (receipts are typically 1 page)
    const pagesToRead = Math.min(pdf.numPages, 3);
    for (let i = 1; i <= pagesToRead; i++) {
      const page = await pdf.getPage(i);
      const content = await page.getTextContent();
      const pageText = content.items.map((item) => item.str).join(' ');
      textParts.push(pageText);
    }
    return textParts.join('\n');
  } catch (err) {
    console.warn('PDF text extraction failed:', err);
    return '';
  }
}

/** Render the first page of a PDF to a data-URL image for OCR fallback. */
async function pdfPageToImage(arrayBuffer: ArrayBuffer): Promise<string> {
  try {
    if (!pdfWorkerConfigured) {
      GlobalWorkerOptions.workerSrc = `https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/pdf.worker.min.mjs`;
      pdfWorkerConfigured = true;
    }
    const pdf = await getDocument({ data: arrayBuffer }).promise;
    const page = await pdf.getPage(1);
    const viewport = page.getViewport({ scale: 2 }); // 2x for better OCR quality
    const canvas = document.createElement('canvas');
    canvas.width = viewport.width;
    canvas.height = viewport.height;
    const ctx = canvas.getContext('2d')!;
    await page.render({ canvasContext: ctx, viewport }).promise;
    return canvas.toDataURL('image/png');
  } catch (err) {
    console.warn('PDF page render failed:', err);
    return '';
  }
}

/** Convert a base64 data-URL to an ArrayBuffer. */
function dataUrlToArrayBuffer(dataUrl: string): ArrayBuffer {
  const base64 = dataUrl.split(',')[1];
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes.buffer;
}

/* ------------------------------------------------------------------ */
/*  OCR helpers                                                        */
/* ------------------------------------------------------------------ */

/** Run Tesseract OCR on an image data-URL. Returns recognised text. */
async function ocrImage(dataUrl: string): Promise<string> {
  try {
    const worker = await Tesseract.createWorker('eng');
    const { data } = await worker.recognize(dataUrl);
    await worker.terminate();
    return data.text;
  } catch (err) {
    console.warn('Tesseract OCR failed:', err);
    return '';
  }
}

/** Parse the total dollar amount from OCR text. */
function parseAmount(text: string): number {
  const lines = text.split('\n').map((l) => l.trim()).filter(Boolean);
  // Look for a "Total" line (not subtotal)
  for (const line of lines) {
    if (/total/i.test(line) && !/sub\s*total/i.test(line)) {
      const m = line.match(/\$?\s*([\d,]+\.\d{2})/);
      if (m) return parseFloat(m[1].replace(/,/g, ''));
    }
  }
  // Fallback: largest dollar amount in the text
  const all: number[] = [];
  for (const line of lines) {
    for (const m of line.matchAll(/\$?\s*([\d,]+\.\d{2})/g)) {
      all.push(parseFloat(m[1].replace(/,/g, '')));
    }
  }
  return all.length ? Math.max(...all) : 0;
}

/** Parse the establishment name — typically the first meaningful text line. */
function parseEstablishment(text: string): string {
  for (const line of text.split('\n').map((l) => l.trim()).filter(Boolean)) {
    if (/^\d+$/.test(line)) continue;                                  // just numbers
    if (/^\(?\d{3}\)?[\s.-]\d{3}[\s.-]\d{4}$/.test(line)) continue;   // phone
    if (/^\d+\s+(N|S|E|W|North|South|East|West)\b/i.test(line)) continue; // address
    if (line.length < 3) continue;
    return line;
  }
  return '';
}

/** Parse a date string (YYYY-MM-DD) from receipt text. */
function parseDate(text: string): string {
  const patterns: RegExp[] = [
    /(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})/,   // MM/DD/YYYY
    /(\d{4})[/.-](\d{1,2})[/.-](\d{1,2})/,   // YYYY-MM-DD
    /(\d{1,2})[/.-](\d{1,2})[/.-](\d{2})\b/, // MM/DD/YY
  ];
  for (const pat of patterns) {
    const m = text.match(pat);
    if (!m) continue;
    let y: number, mo: number, d: number;
    if (/^\d{4}$/.test(m[1])) { y = +m[1]; mo = +m[2]; d = +m[3]; }
    else if (m[3].length === 2) { mo = +m[1]; d = +m[2]; y = 2000 + +m[3]; }
    else { mo = +m[1]; d = +m[2]; y = +m[3]; }
    if (mo >= 1 && mo <= 12 && d >= 1 && d <= 31 && y >= 2020 && y <= 2099)
      return `${y}-${String(mo).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
  }
  return '';
}

/** Parse a time string (HH:mm) from receipt text. */
function parseTime(text: string): string {
  // 12-hour format: 1:23 PM, 12:05 am, etc.
  const m12 = text.match(/(\d{1,2}):(\d{2})\s*(AM|PM|am|pm)/);
  if (m12) {
    let h = parseInt(m12[1], 10);
    const min = m12[2];
    const ampm = m12[3].toUpperCase();
    if (ampm === 'PM' && h < 12) h += 12;
    if (ampm === 'AM' && h === 12) h = 0;
    return `${String(h).padStart(2, '0')}:${min}`;
  }
  // 24-hour format: 13:45, 09:30
  const m24 = text.match(/\b([01]?\d|2[0-3]):([0-5]\d)\b/);
  if (m24) return `${String(+m24[1]).padStart(2, '0')}:${m24[2]}`;
  return '';
}

/** Infer meal type from a HH:mm time string. */
function mealTypeFromTime(time: string): 'Breakfast' | 'Lunch' | 'Dinner' {
  if (!time) return 'Lunch'; // default when no time found
  const [h] = time.split(':').map(Number);
  if (h < 11) return 'Breakfast';
  if (h < 16) return 'Lunch';
  return 'Dinner';
}

/* ------------------------------------------------------------------ */
/*  Category-detection keyword lists                                   */
/* ------------------------------------------------------------------ */
const LODGING_KEYWORDS = [
  'hotel', 'motel', 'inn', 'resort', 'suites', 'lodge', 'marriott',
  'hilton', 'hyatt', 'hampton', 'holiday inn', 'best western',
  'courtyard', 'fairfield', 'la quinta', 'comfort inn', 'comfort suites',
  'residence inn', 'springhill', 'towneplace', 'embassy suites',
  'doubletree', 'radisson', 'sheraton', 'westin', 'wyndham',
  'choice hotels', 'drury', 'sleep inn', 'quality inn', 'days inn',
  'super 8', 'ramada', 'extended stay', 'homewood',
];
const AIRFARE_TRANSPORT_KEYWORDS = [
  'airline', 'airlines', 'airways', 'air lines',
  'american air', 'delta air', 'united air', 'southwest', 'frontier',
  'spirit', 'jetblue', 'alaska air', 'allegiant',
  'taxi', 'cab', 'lyft', 'uber', 'rideshare',
  'bus', 'transit', 'greyhound', 'amtrak', 'railway', 'railroad',
  'metro', 'subway', 'shuttle',
];
const CAR_RENTAL_GAS_PARKING_KEYWORDS = [
  'hertz', 'avis', 'enterprise', 'budget rent', 'national car',
  'dollar rent', 'thrifty', 'alamo', 'sixt',
  'shell', 'chevron', 'exxon', 'mobil', 'bp ', 'circle k',
  'quiktrip', 'qt ', 'casey', 'kum & go', 'kwik', 'pilot',
  'loves', "love's", 'flying j', 'speedway', 'racetrac', 'wawa',
  'gas', 'fuel', 'petroleum', 'convenience',
  'parking', 'park ', 'garage', 'spothero', 'parkwhiz', 'parkme',
];
const FOOD_KEYWORDS = [
  'restaurant', 'cafe', 'coffee', 'grill', 'diner', 'bistro', 'bar ',
  'pizz', 'burger', 'taco', 'sushi', 'bbq', 'barbecue', 'steakhouse',
  'bakery', 'deli', 'pub ', 'kitchen', 'eatery', 'cantina', 'buffet',
  'chipotle', 'panera', 'chick-fil-a', 'subway', 'wendy', 'arby',
  'mcdonald', 'starbucks', 'dunkin', 'sonic', 'whataburger',
  'applebee', 'chili', 'olive garden', 'outback', 'cracker barrel',
  'waffle house', 'ihop', 'denny', 'panda express', 'five guys',
  'popeye', 'raising cane', 'jack in the box', 'in-n-out',
  'texas roadhouse', 'longhorn', 'red lobster', 'buffalo wild',
];
const ENTERTAINMENT_KEYWORDS = [
  'entertainment', 'theater', 'theatre', 'cinema', 'bowling',
  'golf', 'country club', 'topgolf', 'concert', 'arena', 'stadium',
  'event', 'tickets', 'amusement',
];

/** Detect the most likely expense category from vendor name + full OCR text. */
function detectCategory(
  vendor: string,
  fullText: string,
): string {
  const combined = `${vendor}\n${fullText}`.toLowerCase();
  const test = (keywords: string[]) => keywords.some((kw) => combined.includes(kw));

  if (test(LODGING_KEYWORDS))              return 'Lodging';
  if (test(AIRFARE_TRANSPORT_KEYWORDS))    return 'Airfare / Local Transport';
  if (test(CAR_RENTAL_GAS_PARKING_KEYWORDS)) return 'Car Rental / Gas / Parking';
  if (test(ENTERTAINMENT_KEYWORDS))        return 'Entertainment';
  if (test(FOOD_KEYWORDS))                 return '';  // leave blank — food sub-type chosen by meal time
  return '';  // unrecognised — leave blank for manual selection
}

/** Build an ISO date string (YYYY-MM-DD) from a Date object. */
function toISODate(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** Run full OCR pipeline on an image or PDF and extract structured data. */
async function extractReceiptData(
  file: File, dataUrl: string,
): Promise<{ vendor: string; amount: number; date: string; time: string; category: string }> {
  const isImage = file.type.startsWith('image/');
  const isPdf = file.type === 'application/pdf';

  // Fallback date: use the file's lastModified timestamp (often the date
  // the photo was taken), or today if lastModified is unavailable.
  const fallbackDate = toISODate(new Date(file.lastModified || Date.now()));

  let ocrText = '';

  if (isImage) {
    ocrText = await ocrImage(dataUrl);
  } else if (isPdf) {
    const arrayBuffer = dataUrlToArrayBuffer(dataUrl);
    // First try extracting text from the PDF text layer (fast, accurate)
    ocrText = await extractPdfText(arrayBuffer);
    // If no text layer, render to image and OCR
    if (!ocrText.trim()) {
      const pageImage = await pdfPageToImage(arrayBuffer);
      if (pageImage) ocrText = await ocrImage(pageImage);
    }
  }

  if (ocrText.trim()) {
    const vendor = parseEstablishment(ocrText);
    return {
      vendor,
      amount: parseAmount(ocrText),
      date: parseDate(ocrText) || fallbackDate,
      time: parseTime(ocrText),
      category: detectCategory(vendor, ocrText),
    };
  }
  // No text found — try to detect category from file name
  const category = detectCategory(file.name, '');
  return { vendor: '', amount: 0, date: fallbackDate, time: '', category };
}

/* ------------------------------------------------------------------ */
/*  File → base64                                                      */
/* ------------------------------------------------------------------ */
function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

/* ------------------------------------------------------------------ */
/*  Props                                                              */
/* ------------------------------------------------------------------ */
export interface ParsedReceiptData {
  date: string;
  vendor: string;
  amount: number;
  mealType: 'Breakfast' | 'Lunch' | 'Dinner';
  category: string;
}

interface ReceiptUploadProps {
  receipts: Receipt[];
  onChange: (receipts: Receipt[]) => void;
  onReceiptsParsed?: (parsed: ParsedReceiptData[]) => void;
  weekEndedDate?: string;
}

/* ------------------------------------------------------------------ */
/*  Component                                                          */
/* ------------------------------------------------------------------ */
const ReceiptUpload: React.FC<ReceiptUploadProps> = ({ receipts, onChange, onReceiptsParsed, weekEndedDate }) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [showArchived, setShowArchived] = useState(false);
  const [archivedReceipts, setArchivedReceipts] = useState<Receipt[]>([]);
  const [archiveCount, setArchiveCount] = useState(0);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [populatedIds, setPopulatedIds] = useState<Set<string>>(new Set());
  const [notPopulatedIds, setNotPopulatedIds] = useState<Set<string>>(new Set());
  const [duplicateError, setDuplicateError] = useState<string | null>(null);

  /* ---- Filter state ------------------------------------------------ */
  const [filterDate, setFilterDate] = useState('');
  const [filterStatus, setFilterStatus] = useState<'' | 'populated' | 'not-populated' | 'pending'>('');
  const [filterCategory, setFilterCategory] = useState('');

  const hasActiveFilters = !!filterDate || !!filterStatus || !!filterCategory;

  const filteredReceipts = useMemo(() => {
    if (!hasActiveFilters) return receipts;
    return receipts.filter((r) => {
      if (filterDate && r.ocrDate !== filterDate) return false;
      if (filterCategory && r.linkedCategory !== filterCategory) return false;
      if (filterStatus) {
        const isPop = populatedIds.has(r.id) || r.populated;
        const isNotPop = notPopulatedIds.has(r.id);
        if (filterStatus === 'populated' && !isPop) return false;
        if (filterStatus === 'not-populated' && !isNotPop) return false;
        if (filterStatus === 'pending' && (isPop || isNotPop)) return false;
      }
      return true;
    });
  }, [receipts, filterDate, filterStatus, filterCategory, populatedIds, notPopulatedIds, hasActiveFilters]);

  const clearFilters = useCallback(() => {
    setFilterDate('');
    setFilterStatus('');
    setFilterCategory('');
  }, []);

  /* Load persisted receipts on mount & run archival sweep */
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const archived = await archiveExpiredReceipts();
      if (archived > 0) setArchiveCount(archived);

      const active = await getActiveReceipts();
      if (!cancelled && active.length > 0 && receipts.length === 0) {
        onChange(active);
      }
    })();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* ---- Upload handler — runs OCR and auto-populates M&E ----------- */
  const handleFileSelect = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setUploading(true);
    setDuplicateError(null);
    const newReceipts: Receipt[] = [];
    const duplicateNames: string[] = [];

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      if (!ALLOWED_TYPES.includes(file.type)) continue;
      if (file.size > MAX_FILE_SIZE) continue;

      const dataUrl = await fileToBase64(file);

      // Check for duplicates against existing receipts and current batch
      const isDuplicate = receipts.some(
        (r) => r.fileName === file.name && r.data.length === dataUrl.length && r.data === dataUrl,
      ) || newReceipts.some(
        (r) => r.fileName === file.name && r.data.length === dataUrl.length && r.data === dataUrl,
      );
      if (isDuplicate) {
        duplicateNames.push(file.name);
        continue;
      }

      const ocr = await extractReceiptData(file, dataUrl);

      const receipt: Receipt = {
        id: generateReceiptId(),
        fileName: file.name,
        mimeType: file.type,
        data: dataUrl,
        ocrAmount: ocr.amount,
        ocrVendor: ocr.vendor,
        ocrDate: ocr.date,
        ocrTime: ocr.time,
        linkedCategory: ocr.category,
        uploadedAt: new Date().toISOString(),
        archiveAfter: computeArchiveDate(),
        archived: false,
        populated: false,
      };

      await saveReceipt(receipt);
      newReceipts.push(receipt);
    }

    const allReceipts = [...receipts, ...newReceipts];
    onChange(allReceipts);

    setUploading(false);
    if (fileInputRef.current) fileInputRef.current.value = '';
    if (duplicateNames.length > 0) {
      setDuplicateError(
        `Duplicate receipt${duplicateNames.length > 1 ? 's' : ''} skipped: ${duplicateNames.join(', ')}`,
      );
    }
  }, [receipts, onChange, onReceiptsParsed]);

  /* ---- Inline field edit handler ----------------------------------- */
  const handleFieldChange = useCallback(async (
    id: string,
    field: 'ocrVendor' | 'ocrAmount' | 'ocrDate',
    raw: string,
  ) => {
    const value = field === 'ocrAmount' ? parseFloat(raw) || 0 : raw;
    const updated = receipts.map((r) =>
      r.id === id ? { ...r, [field]: value } : r,
    );
    const receipt = updated.find((r) => r.id === id);
    if (receipt) await saveReceipt(receipt);
    onChange(updated);
  }, [receipts, onChange]);

  /* ---- "Populate Expenses" — sends selected receipt data to expense grids --- */
  const handlePopulateExpenses = useCallback(async () => {
    if (!onReceiptsParsed) return;
    const selected = receipts.filter((r) => selectedIds.has(r.id));
    const alreadyPopulated = selected.filter((r) => populatedIds.has(r.id));
    const fresh = selected.filter((r) => !populatedIds.has(r.id));

    if (alreadyPopulated.length > 0) {
      setDuplicateError(
        `Already populated: ${alreadyPopulated.map((r) => r.fileName).join(', ')}`,
      );
    }

    const parsed: ParsedReceiptData[] = fresh
      .filter((r) => !r.archived && (r.ocrVendor || r.ocrAmount > 0))
      .map((r) => ({
        date: r.ocrDate,
        vendor: r.ocrVendor,
        amount: r.ocrAmount,
        mealType: mealTypeFromTime(r.ocrTime),
        category: r.linkedCategory,
      }));
    if (parsed.length > 0) {
      onReceiptsParsed(parsed);

      // Determine which receipts fell within the form week
      let sundayMs = -Infinity;
      let saturdayMs = Infinity;
      if (weekEndedDate) {
        const sat = new Date(weekEndedDate + 'T00:00:00');
        const sun = new Date(sat);
        sun.setDate(sat.getDate() - 6);
        sundayMs = sun.getTime();
        saturdayMs = sat.getTime();
      }

      const newPopulated = new Set<string>();
      const newNotPopulated = new Set<string>();

      for (const r of fresh) {
        if (r.archived || (!r.ocrVendor && r.ocrAmount <= 0)) continue;
        if (!r.ocrDate || r.ocrAmount <= 0) {
          newNotPopulated.add(r.id);
          continue;
        }
        const rd = new Date(r.ocrDate + 'T00:00:00').getTime();
        if (!weekEndedDate || rd < sundayMs || rd > saturdayMs) {
          newNotPopulated.add(r.id);
        } else {
          newPopulated.add(r.id);
        }
      }

      setPopulatedIds((prev) => {
        const next = new Set(prev);
        newPopulated.forEach((id) => next.add(id));
        return next;
      });
      setNotPopulatedIds((prev) => {
        const next = new Set(prev);
        newNotPopulated.forEach((id) => next.add(id));
        return next;
      });

      // Persist populated flag on receipts in IndexedDB
      if (newPopulated.size > 0) {
        const updated = receipts.map((r) =>
          newPopulated.has(r.id) ? { ...r, populated: true } : r,
        );
        for (const r of updated) {
          if (newPopulated.has(r.id)) await saveReceipt(r);
        }
        onChange(updated);
      }
    }
  }, [receipts, selectedIds, populatedIds, onReceiptsParsed, weekEndedDate]);

  /* ---- Delete handler ---------------------------------------------- */
  const handleDelete = useCallback(async (id: string) => {
    await deleteReceipt(id);
    onChange(receipts.filter((r) => r.id !== id));
  }, [receipts, onChange]);

  /* ---- Category link handler --------------------------------------- */
  const handleCategoryChange = useCallback(async (id: string, category: string) => {
    const updated = receipts.map((r) =>
      r.id === id ? { ...r, linkedCategory: category, populated: false } : r,
    );
    const receipt = updated.find((r) => r.id === id);
    if (receipt) await saveReceipt(receipt);
    // Allow re-population when category changes on an already-populated receipt
    setPopulatedIds((prev) => {
      if (!prev.has(id)) return prev;
      const next = new Set(prev);
      next.delete(id);
      return next;
    });
    setNotPopulatedIds((prev) => {
      if (!prev.has(id)) return prev;
      const next = new Set(prev);
      next.delete(id);
      return next;
    });
    onChange(updated);
  }, [receipts, onChange]);

  /* ---- Selection handlers ------------------------------------------ */
  const toggleSelectOne = useCallback((id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const toggleSelectAll = useCallback(() => {
    const visibleIds = filteredReceipts.map((r) => r.id);
    setSelectedIds((prev) => {
      const allSelected = visibleIds.every((id) => prev.has(id));
      if (allSelected) {
        const next = new Set(prev);
        visibleIds.forEach((id) => next.delete(id));
        return next;
      }
      const next = new Set(prev);
      visibleIds.forEach((id) => next.add(id));
      return next;
    });
  }, [filteredReceipts]);

  /* ---- Archive selected receipts ----------------------------------- */
  const handleArchiveSelected = useCallback(async () => {
    for (const id of selectedIds) {
      await archiveReceipt(id);
    }
    onChange(receipts.filter((r) => !selectedIds.has(r.id)));
    setSelectedIds(new Set());
  }, [selectedIds, receipts, onChange]);

  /* ---- Load archived ----------------------------------------------- */
  const toggleArchived = useCallback(async () => {
    if (!showArchived) {
      const archived = await getArchivedReceipts();
      setArchivedReceipts(archived);
    }
    setShowArchived((prev) => !prev);
  }, [showArchived]);

  const hasPopulateData = selectedIds.size > 0 &&
    receipts.some((r) => selectedIds.has(r.id) && !r.archived && (r.ocrVendor || r.ocrAmount > 0));

  /* ================================================================== */
  return (
    <Paper elevation={2} sx={{ p: 3, mb: 3, borderTop: `4px solid ${PRIMARY}` }}>
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
        <Typography variant="h6" sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <DescriptionIcon sx={{ color: PRIMARY }} />
          Receipt Upload
        </Typography>
        {archiveCount > 0 && (
          <Chip
            label={`${archiveCount} receipt(s) auto-archived`}
            color="info"
            size="small"
            icon={<ArchiveIcon />}
          />
        )}
      </Box>

      <Typography variant="body2" sx={{ mb: 2, color: 'text.secondary' }}>
        Upload receipt images (JPEG, PNG, WebP) or PDF files (max 10 MB each).
        The app will read each receipt and auto‑fill the establishment, date, and total below
        and in the Meals &amp; Entertainment section. You can correct any field before submitting.
      </Typography>

      {/* Upload button & hidden input */}
      <Box sx={{ mb: 3 }}>
        <input
          ref={fileInputRef}
          type="file"
          accept=".jpg,.jpeg,.png,.webp,.pdf"
          multiple
          style={{ display: 'none' }}
          onChange={handleFileSelect}
        />
        <Button
          variant="outlined"
          startIcon={<CloudUploadIcon />}
          onClick={() => fileInputRef.current?.click()}
          disabled={uploading}
          sx={{ mr: 2 }}
        >
          {uploading ? 'Reading receipts…' : 'Upload Receipts'}
        </Button>
        {uploading && <LinearProgress sx={{ mt: 1 }} />}
      </Box>

      {/* Duplicate receipt error */}
      {duplicateError && (
        <Alert
          severity="error"
          onClose={() => setDuplicateError(null)}
          sx={{ mb: 2, borderRadius: 2 }}
        >
          {duplicateError}
        </Alert>
      )}

      {/* Active receipts table */}
      {receipts.length > 0 && (
        <>
          {/* ---- Filter bar ---- */}
          <Stack direction="row" spacing={2} alignItems="center" sx={{ mb: 2 }} flexWrap="wrap" useFlexGap>
            <FilterListIcon fontSize="small" sx={{ color: 'text.secondary' }} />
            <TextField
              size="small"
              type="date"
              label="Date"
              value={filterDate}
              onChange={(e) => setFilterDate(e.target.value)}
              InputLabelProps={{ shrink: true }}
              sx={{ width: 160 }}
            />
            <FormControl size="small" sx={{ minWidth: 150 }}>
              <InputLabel id="filter-status-label">Status</InputLabel>
              <Select
                labelId="filter-status-label"
                label="Status"
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value as typeof filterStatus)}
              >
                <MenuItem value=""><em>All</em></MenuItem>
                <MenuItem value="populated">Populated</MenuItem>
                <MenuItem value="not-populated">Not Populated</MenuItem>
                <MenuItem value="pending">Pending</MenuItem>
              </Select>
            </FormControl>
            <FormControl size="small" sx={{ minWidth: 180 }}>
              <InputLabel id="filter-category-label">Expense Category</InputLabel>
              <Select
                labelId="filter-category-label"
                label="Expense Category"
                value={filterCategory}
                onChange={(e) => setFilterCategory(e.target.value)}
              >
                <MenuItem value=""><em>All</em></MenuItem>
                {EXPENSE_CATEGORIES.map((cat) => (
                  <MenuItem key={cat} value={cat}>{cat}</MenuItem>
                ))}
              </Select>
            </FormControl>
            {hasActiveFilters && (
              <Button size="small" startIcon={<ClearIcon />} onClick={clearFilters} sx={{ textTransform: 'none' }}>
                Clear filters
              </Button>
            )}
            {hasActiveFilters && (
              <Typography variant="body2" color="text.secondary">
                Showing {filteredReceipts.length} of {receipts.length}
              </Typography>
            )}
          </Stack>

          <TableContainer component={Card} variant="outlined" sx={{ mb: 2 }}>
            <Table size="small" aria-label="Uploaded receipts">
              <TableHead>
                <TableRow>
                  <TableCell padding="checkbox">
                    <Checkbox
                      indeterminate={
                        filteredReceipts.some((r) => selectedIds.has(r.id)) &&
                        !filteredReceipts.every((r) => selectedIds.has(r.id))
                      }
                      checked={filteredReceipts.length > 0 && filteredReceipts.every((r) => selectedIds.has(r.id))}
                      onChange={toggleSelectAll}
                      inputProps={{ 'aria-label': 'Select all visible receipts' }}
                      size="small"
                    />
                  </TableCell>
                  <TableCell>File</TableCell>
                  <TableCell>Establishment</TableCell>
                  <TableCell>Total ($)</TableCell>
                  <TableCell>Date</TableCell>
                  <TableCell>Expense Category</TableCell>
                  <TableCell align="center">Status</TableCell>
                  <TableCell align="center">Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {filteredReceipts.map((r) => (
                  <TableRow key={r.id} hover selected={selectedIds.has(r.id)}>
                    <TableCell padding="checkbox">
                      <Checkbox
                        checked={selectedIds.has(r.id)}
                        onChange={() => toggleSelectOne(r.id)}
                        inputProps={{ 'aria-label': `Select ${r.fileName}` }}
                        size="small"
                      />
                    </TableCell>
                    <TableCell>
                      <Stack direction="row" alignItems="center" spacing={1}>
                        {r.mimeType.startsWith('image/') ? (
                          <Box
                            component="img"
                            src={r.data}
                            alt={r.fileName}
                            sx={{ width: 36, height: 36, objectFit: 'cover', borderRadius: 1 }}
                          />
                        ) : (
                          <DescriptionIcon fontSize="small" />
                        )}
                        <Typography variant="body2" noWrap sx={{ maxWidth: 120 }}>
                          {r.fileName}
                        </Typography>
                      </Stack>
                    </TableCell>
                    <TableCell>
                      <TextField
                        size="small"
                        variant="outlined"
                        placeholder="Restaurant / Store"
                        value={r.ocrVendor}
                        onChange={(e) => handleFieldChange(r.id, 'ocrVendor', e.target.value)}
                        sx={{ minWidth: 160 }}
                        inputProps={{ 'aria-label': `Establishment for ${r.fileName}` }}
                      />
                    </TableCell>
                    <TableCell>
                      <TextField
                        size="small"
                        variant="outlined"
                        type="number"
                        placeholder="0.00"
                        value={r.ocrAmount || ''}
                        onChange={(e) => handleFieldChange(r.id, 'ocrAmount', e.target.value)}
                        sx={{ width: 110 }}
                        inputProps={{ min: 0, step: '0.01', 'aria-label': `Amount for ${r.fileName}` }}
                      />
                    </TableCell>
                    <TableCell>
                      <TextField
                        size="small"
                        variant="outlined"
                        type="date"
                        value={r.ocrDate}
                        onChange={(e) => handleFieldChange(r.id, 'ocrDate', e.target.value)}
                        sx={{ width: 150 }}
                        inputProps={{ 'aria-label': `Date for ${r.fileName}` }}
                      />
                    </TableCell>
                    <TableCell>
                      <Select
                        size="small"
                        value={r.linkedCategory}
                        onChange={(e) => handleCategoryChange(r.id, e.target.value)}
                        displayEmpty
                        sx={{ minWidth: 160, fontSize: '13px' }}
                      >
                        <MenuItem value=""><em>Link to category…</em></MenuItem>
                        {EXPENSE_CATEGORIES.map((cat) => (
                          <MenuItem key={cat} value={cat}>{cat}</MenuItem>
                        ))}
                      </Select>
                    </TableCell>
                    <TableCell align="center">
                      {(populatedIds.has(r.id) || r.populated) ? (
                        <Chip
                          icon={<CheckCircleIcon />}
                          label="Populated"
                          size="small"
                          color="success"
                          variant="outlined"
                        />
                      ) : notPopulatedIds.has(r.id) ? (
                        <Chip
                          icon={<WarningAmberIcon />}
                          label="Not Populated"
                          size="small"
                          color="warning"
                          variant="filled"
                        />
                      ) : (
                        <Chip
                          label="Pending"
                          size="small"
                          color="default"
                          variant="outlined"
                        />
                      )}
                    </TableCell>
                    <TableCell align="center">
                      <Tooltip title="Preview">
                        <IconButton
                          size="small"
                          onClick={() => setPreviewUrl(previewUrl === r.data ? null : r.data)}
                        >
                          <VisibilityIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                      <Tooltip title="Delete">
                        <IconButton size="small" color="error" onClick={() => handleDelete(r.id)}>
                          <DeleteIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>

          {/* Action buttons */}
          <Stack direction="row" spacing={2} sx={{ mb: 2 }}>
            <Button
              variant="contained"
              startIcon={<SendIcon />}
              onClick={handlePopulateExpenses}
              disabled={!hasPopulateData}
            >
              Populate Expenses ({selectedIds.size})
            </Button>
            <Button
              variant="outlined"
              startIcon={<ArchiveIcon />}
              onClick={handleArchiveSelected}
              disabled={selectedIds.size === 0}
              color="info"
            >
              Archive Selected ({selectedIds.size})
            </Button>
          </Stack>
        </>
      )}

      {/* Preview panel */}
      {previewUrl && (
        <Card variant="outlined" sx={{ mb: 2, p: 2, textAlign: 'center', background: alpha(PRIMARY, 0.02) }}>
          {previewUrl.startsWith('data:application/pdf') ? (
            <Typography variant="body2" color="text.secondary">
              PDF preview not available — file stored for submission.
            </Typography>
          ) : (
            <Box
              component="img"
              src={previewUrl}
              alt="Receipt preview"
              sx={{ maxWidth: '100%', maxHeight: 400, borderRadius: 2 }}
            />
          )}
          <Button size="small" onClick={() => setPreviewUrl(null)} sx={{ mt: 1 }}>
            Close Preview
          </Button>
        </Card>
      )}

      {/* Archived receipts toggle */}
      <Button
        size="small"
        startIcon={showArchived ? <ExpandLessIcon /> : <ExpandMoreIcon />}
        endIcon={<ArchiveIcon />}
        onClick={toggleArchived}
        sx={{ textTransform: 'none', color: 'text.secondary' }}
      >
        {showArchived ? 'Hide Archived Receipts' : 'View Archived Receipts'}
      </Button>

      <Collapse in={showArchived}>
        <Box sx={{ mt: 2 }}>
          {archivedReceipts.length === 0 ? (
            <Typography variant="body2" color="text.secondary" sx={{ ml: 2 }}>
              No archived receipts.
            </Typography>
          ) : (
            <CardContent sx={{ p: 1 }}>
              <Typography variant="subtitle2" sx={{ mb: 1 }}>
                Archived Receipts ({archivedReceipts.length})
              </Typography>
              {archivedReceipts.map((r) => (
                <Chip
                  key={r.id}
                  icon={<DescriptionIcon />}
                  label={`${r.fileName} — ${r.linkedCategory || 'Uncategorized'}`}
                  variant="outlined"
                  size="small"
                  sx={{ mr: 0.5, mb: 0.5 }}
                />
              ))}
            </CardContent>
          )}
        </Box>
      </Collapse>
    </Paper>
  );
};

export default ReceiptUpload;
