"""Tests for parsers module — document parsing and text extraction."""

import pytest
from pathlib import Path
from unittest.mock import Mock, patch, MagicMock

from src.parsers.document_parser import DocumentParser
from src.parsers.text_parser import TextParser
from src.utils.config import Config
from src.utils.exceptions import DocumentParseError


@pytest.fixture
def config():
    """Mock config for testing."""
    return Mock(spec=Config)


@pytest.fixture
def parser(config):
    """Create DocumentParser instance."""
    return DocumentParser(config)


class TestDocumentParser:

    def test_parse_txt_file(self, parser, tmp_path):
        """Test parsing a simple TXT file."""
        txt_file = tmp_path / "test.txt"
        txt_file.write_text("Process starts at HR.\nHR reviews application.\nContact applicant.")

        text = parser.parse(txt_file)
        assert "Process starts at HR" in text
        assert "HR reviews" in text

    def test_parse_txt_file_latin1(self, parser, tmp_path):
        """Test parsing TXT with latin-1 encoding fallback."""
        txt_file = tmp_path / "test_latin.txt"
        txt_file.write_text("Process with caf\xe9", encoding='latin-1')

        text = parser.parse(txt_file)
        assert len(text) > 0

    def test_parse_nonexistent_file(self, parser):
        """Test error raised for a nonexistent file."""
        with pytest.raises(DocumentParseError) as exc_info:
            parser.parse("/nonexistent/file.docx")
        assert "File not found" in str(exc_info.value)

    def test_parse_unsupported_format(self, parser, tmp_path):
        """Test error raised for an unsupported file format."""
        unsupported = tmp_path / "test.xyz"
        unsupported.write_text("test")

        with pytest.raises(DocumentParseError) as exc_info:
            parser.parse(unsupported)
        assert "Unsupported file type" in str(exc_info.value)

    def test_parse_empty_file(self, parser, tmp_path):
        """Test error raised for an empty document."""
        empty_file = tmp_path / "empty.txt"
        empty_file.write_text("")

        with pytest.raises(DocumentParseError) as exc_info:
            parser.parse(empty_file)
        assert "empty or contains no extractable text" in str(exc_info.value)

    def test_parse_whitespace_only_file(self, parser, tmp_path):
        """Test error raised for a file containing only whitespace."""
        ws_file = tmp_path / "whitespace.txt"
        ws_file.write_text("   \n\n   ")

        with pytest.raises(DocumentParseError) as exc_info:
            parser.parse(ws_file)
        assert "empty or contains no extractable text" in str(exc_info.value)

    @patch('src.parsers.document_parser.DocxDocument')
    def test_parse_docx_file(self, mock_docx_class, parser, tmp_path):
        """Test parsing DOCX file (mocked)."""
        docx_file = tmp_path / "test.docx"
        docx_file.write_bytes(b"fake docx")

        mock_para1 = MagicMock()
        mock_para1.text = "Vendor submits request"
        mock_para2 = MagicMock()
        mock_para2.text = "HR reviews"

        mock_doc = MagicMock()
        mock_doc.paragraphs = [mock_para1, mock_para2]
        mock_doc.tables = []
        mock_docx_class.return_value = mock_doc

        text = parser.parse(docx_file)
        assert "Vendor submits request" in text
        assert "HR reviews" in text

    @patch('src.parsers.document_parser.DocxDocument')
    def test_parse_docx_with_table(self, mock_docx_class, parser, tmp_path):
        """Test that DOCX table rows are included in extracted text."""
        docx_file = tmp_path / "test_table.docx"
        docx_file.write_bytes(b"fake docx")

        mock_cell1 = MagicMock()
        mock_cell1.text = "Step"
        mock_cell2 = MagicMock()
        mock_cell2.text = "Owner"
        mock_row = MagicMock()
        mock_row.cells = [mock_cell1, mock_cell2]
        mock_table = MagicMock()
        mock_table.rows = [mock_row]

        mock_doc = MagicMock()
        mock_doc.paragraphs = []
        mock_doc.tables = [mock_table]
        mock_docx_class.return_value = mock_doc

        text = parser.parse(docx_file)
        assert "Step" in text
        assert "Owner" in text
        assert "|" in text

    @patch('src.parsers.document_parser.openpyxl.load_workbook')
    def test_parse_xlsx_file(self, mock_load_workbook, parser, tmp_path):
        """Test parsing XLSX file (mocked)."""
        xlsx_file = tmp_path / "test.xlsx"
        xlsx_file.write_bytes(b"fake xlsx")

        mock_sheet = MagicMock()
        mock_sheet.iter_rows.return_value = [
            ("Vendor", "submits", "request"),
            ("HR", "reviews", "application"),
        ]

        mock_workbook = MagicMock()
        mock_workbook.sheetnames = ["Process"]
        mock_workbook.__getitem__ = lambda self, key: mock_sheet
        mock_load_workbook.return_value = mock_workbook

        text = parser.parse(xlsx_file)
        assert "Vendor" in text
        assert "submits" in text

    @patch('src.parsers.document_parser.pdfplumber.open')
    def test_parse_pdf_file(self, mock_pdf_open, parser, tmp_path):
        """Test parsing PDF file (mocked)."""
        pdf_file = tmp_path / "test.pdf"
        pdf_file.write_bytes(b"fake pdf")

        mock_page = MagicMock()
        mock_page.extract_text.return_value = "Approval step completes workflow."

        mock_pdf = MagicMock()
        mock_pdf.pages = [mock_page]
        mock_pdf_open.return_value.__enter__ = lambda self: mock_pdf
        mock_pdf_open.return_value.__exit__ = MagicMock(return_value=False)

        text = parser.parse(pdf_file)
        assert "Approval step" in text

    @patch('src.parsers.document_parser.pdfplumber.open')
    def test_parse_pdf_empty_raises(self, mock_pdf_open, parser, tmp_path):
        """Test that a PDF with no extractable text raises DocumentParseError."""
        pdf_file = tmp_path / "empty.pdf"
        pdf_file.write_bytes(b"fake pdf")

        mock_page = MagicMock()
        mock_page.extract_text.return_value = None

        mock_pdf = MagicMock()
        mock_pdf.pages = [mock_page]
        mock_pdf_open.return_value.__enter__ = lambda self: mock_pdf
        mock_pdf_open.return_value.__exit__ = MagicMock(return_value=False)

        with pytest.raises(DocumentParseError) as exc_info:
            parser.parse(pdf_file)
        assert "empty or contains no extractable text" in str(exc_info.value)

    def test_supported_formats(self, parser):
        """Verify the declared supported format set."""
        assert '.docx' in parser.SUPPORTED_FORMATS
        assert '.xlsx' in parser.SUPPORTED_FORMATS
        assert '.txt' in parser.SUPPORTED_FORMATS
        assert '.pdf' in parser.SUPPORTED_FORMATS


class TestTextParser:

    def test_clean_text_whitespace(self):
        """Test that multiple spaces are collapsed."""
        dirty = "Process  starts   at  HR.\n\n\nHR  reviews."
        clean = TextParser.clean_text(dirty)
        assert "  " not in clean

    def test_clean_text_truncation(self):
        """Test that text is truncated at sentence boundary when max_length is set."""
        long_text = "A" * 50 + ". " + "B" * 50
        result = TextParser.clean_text(long_text, max_length=60)
        assert len(result) <= 60

    def test_clean_text_strip(self):
        """Test leading/trailing whitespace is removed."""
        text = "  hello world  "
        assert TextParser.clean_text(text) == "hello world"

    def test_extract_sentences(self):
        """Test sentence extraction."""
        text = "Process starts. HR reviews. Background check complete."
        sentences = TextParser.extract_sentences(text)
        assert len(sentences) == 3
        assert sentences[0] == "Process starts."

    def test_extract_sentences_question(self):
        """Test that question marks also split sentences."""
        text = "Is HR notified? Yes, always."
        sentences = TextParser.extract_sentences(text)
        assert len(sentences) == 2

    def test_extract_keywords_found(self):
        """Test keyword extraction finds matching keywords."""
        text = "Vendor submits request to HR for approval."
        keywords = TextParser.extract_keywords(text, ["HR", "Vendor", "IT"])
        assert "HR" in keywords
        assert "Vendor" in keywords
        assert "IT" not in keywords

    def test_extract_keywords_case_insensitive(self):
        """Test that keyword matching is case-insensitive."""
        text = "the vendor submits."
        keywords = TextParser.extract_keywords(text, ["Vendor"])
        assert "Vendor" in keywords

    def test_extract_keywords_no_duplicates(self):
        """Test that duplicate keywords are not returned."""
        text = "HR HR HR"
        keywords = TextParser.extract_keywords(text, ["HR", "HR"])
        assert keywords.count("HR") == 1
