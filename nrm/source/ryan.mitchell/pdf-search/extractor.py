"""
PDF text extraction module.
Uses PyMuPDF (fitz) for text-based PDFs with OCR fallback for scanned pages.
"""

import hashlib
import logging
import os
from pathlib import Path
from typing import Optional

import fitz  # PyMuPDF

from ocr import ocr_from_pixmap, is_tesseract_available
from db import get_cached_hash, delete_file_pages, insert_pages, upsert_file_metadata
from metadata import extract_metadata

logger = logging.getLogger(__name__)

# Pages with fewer characters than this threshold are considered scanned/image pages
OCR_TEXT_THRESHOLD = 50

# DPI for rendering pages for OCR (higher = more accurate but slower)
OCR_DPI = 300


def compute_file_hash(filepath: str) -> str:
    """Compute SHA-256 hash of a file for change detection."""
    sha256 = hashlib.sha256()
    with open(filepath, "rb") as f:
        for chunk in iter(lambda: f.read(8192), b""):
            sha256.update(chunk)
    return sha256.hexdigest()


def list_pdfs(folder_path: str) -> list[str]:
    """Recursively list all PDF files in a folder."""
    pdfs = []
    folder = Path(folder_path)
    if not folder.exists():
        logger.error(f"Folder does not exist: {folder_path}")
        return pdfs

    for path in folder.rglob("*.pdf"):
        pdfs.append(str(path))

    # Also match .PDF (case-insensitive on Windows, explicit for Linux)
    for path in folder.rglob("*.PDF"):
        str_path = str(path)
        if str_path not in pdfs:
            pdfs.append(str_path)

    return sorted(pdfs)


def extract_page_text(page: fitz.Page, use_ocr: bool = True) -> tuple[str, str]:
    """
    Extract text from a single PDF page.

    Returns:
        Tuple of (extracted_text, extraction_method).
        extraction_method is either 'text' or 'ocr'.
    """
    # Try direct text extraction first
    text = page.get_text("text").strip()

    if len(text) >= OCR_TEXT_THRESHOLD:
        return text, "text"

    # If text is sparse, try OCR if available
    if use_ocr and is_tesseract_available():
        try:
            pixmap = page.get_pixmap(dpi=OCR_DPI)
            ocr_text = ocr_from_pixmap(pixmap)
            if ocr_text:
                return ocr_text, "ocr"
        except Exception as e:
            logger.warning(f"OCR failed for page {page.number}: {e}")

    # Return whatever text we got (even if minimal)
    return text, "text"


def extract_pdf(
    filepath: str,
    use_ocr: bool = True,
    progress_callback=None
) -> list[dict]:
    """
    Extract text from all pages of a PDF file.

    Args:
        filepath: Path to the PDF file.
        use_ocr: Whether to attempt OCR on scanned pages.
        progress_callback: Optional callable(page_num, total_pages) for progress updates.

    Returns:
        List of page records ready for database insertion.
    """
    filename = os.path.basename(filepath)
    file_hash = compute_file_hash(filepath)
    pages = []

    try:
        doc = fitz.open(filepath)
    except Exception as e:
        logger.error(f"Failed to open PDF '{filepath}': {e}")
        return pages

    try:
        total_pages = len(doc)
        for page_num in range(total_pages):
            page = doc[page_num]
            text, method = extract_page_text(page, use_ocr=use_ocr)

            pages.append({
                "filename": filename,
                "filepath": filepath,
                "file_hash": file_hash,
                "page_number": page_num + 1,  # 1-indexed
                "text": text,
                "extraction_method": method,
            })

            if progress_callback:
                progress_callback(page_num + 1, total_pages)
    finally:
        doc.close()

    return pages


def index_pdf(
    filepath: str,
    use_ocr: bool = True,
    force: bool = False,
    progress_callback=None,
    db_path: Optional[str] = None,
) -> dict:
    """
    Index a single PDF file: extract text and store in the database.
    Skips extraction if the file hasn't changed (same hash) unless force=True.

    Args:
        filepath: Path to the PDF file.
        use_ocr: Whether to attempt OCR on scanned pages.
        force: Force re-extraction even if cached.
        progress_callback: Optional callable(page_num, total_pages).
        db_path: Optional database path override.

    Returns:
        Dict with indexing result: {filepath, status, pages_count, method}
    """
    filename = os.path.basename(filepath)
    file_hash = compute_file_hash(filepath)

    db_kwargs = {"db_path": db_path} if db_path else {}

    # Check if already cached and unchanged
    if not force:
        cached_hash = get_cached_hash(filepath, **db_kwargs)
        if cached_hash == file_hash:
            return {
                "filepath": filepath,
                "filename": filename,
                "status": "skipped",
                "pages_count": 0,
                "reason": "unchanged"
            }

    # Delete old cached pages if they exist
    delete_file_pages(filepath, **db_kwargs)

    # Extract text from all pages
    pages = extract_pdf(filepath, use_ocr=use_ocr, progress_callback=progress_callback)

    if pages:
        insert_pages(pages, **db_kwargs)

        # Extract and store contract metadata
        try:
            pages_text = [p["text"] for p in pages]
            meta = extract_metadata(pages_text)
            upsert_file_metadata(filepath, filename, meta, **db_kwargs)
        except Exception as e:
            logger.warning(f"Metadata extraction failed for '{filepath}': {e}")

    methods_used = set(p["extraction_method"] for p in pages)
    return {
        "filepath": filepath,
        "filename": filename,
        "status": "indexed",
        "pages_count": len(pages),
        "methods": list(methods_used)
    }


def index_folder(
    folder_path: str,
    use_ocr: bool = True,
    force: bool = False,
    file_callback=None,
    page_callback=None,
    db_path: Optional[str] = None,
) -> list[dict]:
    """
    Index all PDFs in a folder.

    Args:
        folder_path: Path to the folder containing PDFs.
        use_ocr: Whether to attempt OCR on scanned pages.
        force: Force re-extraction of all files.
        file_callback: Optional callable(file_index, total_files, filename) for file-level progress.
        page_callback: Optional callable(page_num, total_pages) for page-level progress.
        db_path: Optional database path override.

    Returns:
        List of indexing results per file.
    """
    pdf_files = list_pdfs(folder_path)

    if not pdf_files:
        logger.warning(f"No PDF files found in: {folder_path}")
        return []

    results = []
    total_files = len(pdf_files)

    for i, filepath in enumerate(pdf_files):
        if file_callback:
            file_callback(i + 1, total_files, os.path.basename(filepath))

        try:
            result = index_pdf(
                filepath,
                use_ocr=use_ocr,
                force=force,
                progress_callback=page_callback,
                db_path=db_path,
            )
            results.append(result)
        except Exception as e:
            logger.error(f"Failed to index '{filepath}': {e}")
            results.append({
                "filepath": filepath,
                "filename": os.path.basename(filepath),
                "status": "error",
                "error": str(e)
            })

    return results
