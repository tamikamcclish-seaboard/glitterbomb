"""
Integration tests for extractor.py — PDF text extraction, hashing, and indexing.
"""

import os
import shutil

import fitz
import pytest

from extractor import (
    compute_file_hash,
    list_pdfs,
    extract_page_text,
    extract_pdf,
    index_pdf,
    index_folder,
)
from db import get_index_stats, get_cached_hash, get_file_metadata, init_db


# ─── compute_file_hash ─────────────────────────────────────────────────────

class TestComputeFileHash:
    def test_consistent(self, test_pdf):
        h1 = compute_file_hash(test_pdf)
        h2 = compute_file_hash(test_pdf)
        assert h1 == h2

    def test_is_hex_sha256(self, test_pdf):
        h = compute_file_hash(test_pdf)
        assert len(h) == 64
        assert all(c in "0123456789abcdef" for c in h)

    def test_different_files_different_hash(self, test_pdf, tmp_path):
        other = tmp_path / "other.pdf"
        doc = fitz.open()
        doc.new_page()
        doc.save(str(other))
        doc.close()
        assert compute_file_hash(test_pdf) != compute_file_hash(str(other))


# ─── list_pdfs ──────────────────────────────────────────────────────────────

class TestListPdfs:
    def test_finds_pdfs(self, test_pdf_folder):
        pdfs = list_pdfs(test_pdf_folder)
        assert len(pdfs) == 3  # alpha, beta, gamma (in subfolder)

    def test_recursive(self, test_pdf_folder):
        """Should find PDFs in subdirectories."""
        filenames = [os.path.basename(p) for p in list_pdfs(test_pdf_folder)]
        assert "memo_gamma.pdf" in filenames

    def test_nonexistent_folder(self):
        assert list_pdfs("/nonexistent/path") == []

    def test_empty_folder(self, tmp_path):
        empty = tmp_path / "empty"
        empty.mkdir()
        assert list_pdfs(str(empty)) == []

    def test_returns_sorted(self, test_pdf_folder):
        pdfs = list_pdfs(test_pdf_folder)
        assert pdfs == sorted(pdfs)


# ─── extract_page_text ─────────────────────────────────────────────────────

class TestExtractPageText:
    def test_extracts_text_from_text_page(self, test_pdf):
        doc = fitz.open(test_pdf)
        text, method = extract_page_text(doc[0], use_ocr=False)
        doc.close()
        assert len(text) > 50
        assert method == "text"
        assert "boiler" in text.lower() or "contract" in text.lower()

    def test_sparse_page_method(self, tmp_path):
        """A page with very little text and OCR disabled should still return 'text'."""
        pdf_path = str(tmp_path / "sparse.pdf")
        doc = fitz.open()
        page = doc.new_page()
        page.insert_text((72, 72), "Hi", fontsize=11)
        doc.save(pdf_path)
        doc.close()

        doc = fitz.open(pdf_path)
        text, method = extract_page_text(doc[0], use_ocr=False)
        doc.close()
        # Text is < OCR_TEXT_THRESHOLD but OCR disabled → returns "text" method
        assert method == "text"


# ─── extract_pdf ────────────────────────────────────────────────────────────

class TestExtractPdf:
    def test_returns_all_pages(self, test_pdf):
        pages = extract_pdf(test_pdf, use_ocr=False)
        assert len(pages) == 3

    def test_page_record_structure(self, test_pdf):
        pages = extract_pdf(test_pdf, use_ocr=False)
        for page in pages:
            assert "filename" in page
            assert "filepath" in page
            assert "file_hash" in page
            assert "page_number" in page
            assert "text" in page
            assert "extraction_method" in page

    def test_pages_are_one_indexed(self, test_pdf):
        pages = extract_pdf(test_pdf, use_ocr=False)
        page_nums = [p["page_number"] for p in pages]
        assert page_nums == [1, 2, 3]

    def test_progress_callback(self, test_pdf):
        calls = []
        extract_pdf(test_pdf, use_ocr=False, progress_callback=lambda p, t: calls.append((p, t)))
        assert len(calls) == 3
        assert calls[-1] == (3, 3)

    def test_bad_file_returns_empty(self, tmp_path):
        bad = tmp_path / "bad.pdf"
        bad.write_bytes(b"not a pdf")
        assert extract_pdf(str(bad), use_ocr=False) == []


# ─── index_pdf ──────────────────────────────────────────────────────────────

class TestIndexPdf:
    def test_indexes_new_file(self, test_pdf, initialized_db):
        result = index_pdf(test_pdf, use_ocr=False, db_path=initialized_db)
        assert result["status"] == "indexed"
        assert result["pages_count"] == 3

        stats = get_index_stats(initialized_db)
        assert stats["page_count"] == 3

    def test_skips_unchanged(self, test_pdf, initialized_db):
        index_pdf(test_pdf, use_ocr=False, db_path=initialized_db)
        result2 = index_pdf(test_pdf, use_ocr=False, db_path=initialized_db)
        assert result2["status"] == "skipped"

    def test_force_reindexes(self, test_pdf, initialized_db):
        index_pdf(test_pdf, use_ocr=False, db_path=initialized_db)
        result2 = index_pdf(test_pdf, use_ocr=False, force=True, db_path=initialized_db)
        assert result2["status"] == "indexed"

    def test_extracts_metadata(self, test_pdf, initialized_db):
        index_pdf(test_pdf, use_ocr=False, db_path=initialized_db)
        meta = get_file_metadata(test_pdf, initialized_db)
        # The test PDF has contract-like content; metadata should be extracted
        assert meta is not None

    def test_hash_stored(self, test_pdf, initialized_db):
        index_pdf(test_pdf, use_ocr=False, db_path=initialized_db)
        cached = get_cached_hash(test_pdf, initialized_db)
        assert cached is not None
        assert len(cached) == 64


# ─── index_folder ──────────────────────────────────────────────────────────

class TestIndexFolder:
    def test_indexes_all_pdfs(self, test_pdf_folder, initialized_db):
        results = index_folder(test_pdf_folder, use_ocr=False, db_path=initialized_db)
        assert len(results) == 3
        indexed = [r for r in results if r["status"] == "indexed"]
        assert len(indexed) == 3

    def test_skips_on_reindex(self, test_pdf_folder, initialized_db):
        index_folder(test_pdf_folder, use_ocr=False, db_path=initialized_db)
        results2 = index_folder(test_pdf_folder, use_ocr=False, db_path=initialized_db)
        skipped = [r for r in results2 if r["status"] == "skipped"]
        assert len(skipped) == 3

    def test_file_callback(self, test_pdf_folder, initialized_db):
        calls = []
        index_folder(
            test_pdf_folder,
            use_ocr=False,
            db_path=initialized_db,
            file_callback=lambda i, t, n: calls.append((i, t, n)),
        )
        assert len(calls) == 3
        assert calls[-1][0] == 3  # last file index
        assert calls[-1][1] == 3  # total files

    def test_empty_folder(self, tmp_path, initialized_db):
        empty = tmp_path / "empty"
        empty.mkdir()
        results = index_folder(str(empty), use_ocr=False, db_path=initialized_db)
        assert results == []

    def test_stats_after_indexing(self, test_pdf_folder, initialized_db):
        index_folder(test_pdf_folder, use_ocr=False, db_path=initialized_db)
        stats = get_index_stats(initialized_db)
        assert stats["file_count"] == 3
        assert stats["page_count"] >= 3  # at least 1 page per file
