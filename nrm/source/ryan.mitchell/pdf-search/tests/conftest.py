"""
Shared pytest fixtures for Meridian test suite.
Provides temporary databases, test PDF files, and pre-populated DB states.
"""

import os
import sys
import tempfile
import shutil

import pytest
import fitz  # PyMuPDF

# Ensure project root is importable
PROJECT_ROOT = os.path.dirname(os.path.dirname(__file__))
if PROJECT_ROOT not in sys.path:
    sys.path.insert(0, PROJECT_ROOT)


# ─── Temp Database ──────────────────────────────────────────────────────────

@pytest.fixture
def tmp_db(tmp_path):
    """Yield a path to a fresh temporary SQLite database, cleaned up after test."""
    db_path = str(tmp_path / "test_meridian.db")
    yield db_path
    # Cleanup handled by tmp_path fixture


@pytest.fixture
def initialized_db(tmp_db):
    """Yield a path to an initialized (schema-created) temporary database."""
    from db import init_db
    init_db(db_path=tmp_db)
    return tmp_db


# ─── Test PDF Files ─────────────────────────────────────────────────────────

CONTRACT_TEXT_PAGE1 = (
    "CONSTRUCTION CONTRACT AGREEMENT\n\n"
    "Project Name: Guymon Plant Boiler Replacement\n\n"
    "This Contract Agreement is entered into between Seaboard Foods LLC\n"
    "and ABC Construction Inc., located in Guymon, OK.\n\n"
    "Scope of Work: Replace existing boiler units in Building 4 with\n"
    "three new high-efficiency condensing boilers, including all piping,\n"
    "electrical connections, and control system integration.\n\n"
    "Total Contract Value: $1,250,000.00\n"
    "Equipment Cost: $875,000.00\n"
    "Labor Cost: $375,000.00\n"
)

CONTRACT_TEXT_PAGE2 = (
    "SECTION 2 — TERMS AND CONDITIONS\n\n"
    "2.1 The Contractor shall complete all work within 180 calendar days\n"
    "of the Notice to Proceed.\n\n"
    "2.2 Payment terms: Net 30 days from invoice date.\n\n"
    "2.3 Liquidated damages: $500.00 per calendar day for late completion.\n\n"
    "2.4 The Contractor shall maintain insurance coverage as specified in\n"
    "Exhibit A attached hereto.\n\n"
    "2.5 Any change orders must be approved in writing by the Owner's\n"
    "representative prior to commencement of additional work.\n"
)

CONTRACT_TEXT_PAGE3 = (
    "SECTION 3 — SAFETY REQUIREMENTS\n\n"
    "3.1 All workers must complete site-specific safety orientation.\n"
    "3.2 Personal protective equipment (PPE) is required at all times.\n"
    "3.3 Hot work permits are required for all welding and cutting.\n\n"
    "Environmental compliance: The Contractor shall ensure all waste\n"
    "materials are disposed of in accordance with EPA regulations.\n"
)


@pytest.fixture
def test_pdf(tmp_path):
    """Create a multi-page test PDF with contract-like text. Returns the file path."""
    pdf_path = str(tmp_path / "test_contract.pdf")
    doc = fitz.open()
    for text in [CONTRACT_TEXT_PAGE1, CONTRACT_TEXT_PAGE2, CONTRACT_TEXT_PAGE3]:
        page = doc.new_page(width=612, height=792)  # US Letter
        page.insert_text((72, 72), text, fontsize=11, fontname="helv")
    doc.save(pdf_path)
    doc.close()
    return pdf_path


@pytest.fixture
def test_pdf_folder(tmp_path, test_pdf):
    """
    Create a folder with multiple test PDFs for folder-level indexing tests.
    Returns the folder path.
    """
    folder = tmp_path / "pdf_folder"
    folder.mkdir()

    # Copy base PDF
    shutil.copy(test_pdf, str(folder / "contract_alpha.pdf"))

    # Create a second PDF with different content
    pdf2 = str(folder / "invoice_beta.pdf")
    doc = fitz.open()
    page = doc.new_page(width=612, height=792)
    page.insert_text(
        (72, 72),
        "INVOICE #2025-0042\n\n"
        "Bill To: Seaboard Foods LLC\n"
        "From: Delta Industrial Services\n\n"
        "Description: Quarterly maintenance inspection of conveyor systems\n"
        "Location: St. Joseph, MO\n\n"
        "Amount Due: $24,500.00\n"
        "Payment Terms: Net 30\n",
        fontsize=11,
        fontname="helv",
    )
    doc.save(pdf2)
    doc.close()

    # Create a subfolder with another PDF (tests recursive scan)
    sub = folder / "sub"
    sub.mkdir()
    pdf3 = str(sub / "memo_gamma.pdf")
    doc = fitz.open()
    page = doc.new_page(width=612, height=792)
    page.insert_text(
        (72, 72),
        "MEMORANDUM\n\n"
        "To: Engineering Department\n"
        "Subject: Boiler inspection schedule update\n\n"
        "Please note the updated inspection dates for Q2 2025.\n"
        "All boiler units at the Guymon facility must be inspected.\n",
        fontsize=11,
        fontname="helv",
    )
    doc.save(pdf3)
    doc.close()

    return str(folder)


# ─── Pre-populated Database ────────────────────────────────────────────────

@pytest.fixture
def populated_db(initialized_db, test_pdf):
    """
    Yield an initialized DB pre-populated with indexed pages from the test PDF.
    Returns (db_path, pdf_filepath).
    """
    from extractor import index_pdf
    index_pdf(test_pdf, use_ocr=False, force=True, db_path=initialized_db)
    return initialized_db, test_pdf
