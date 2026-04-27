"""
Document parser — Multi-format document text extraction.

Handles detection and extraction of text from:
- DOCX (Microsoft Word) via python-docx
- XLSX (Microsoft Excel) via openpyxl
- PDF via pdfplumber
- TXT (plain text with encoding detection)
"""

import logging
from pathlib import Path

from docx import Document as DocxDocument
import openpyxl
import pdfplumber

from ..utils.config import Config
from ..utils.exceptions import DocumentParseError

logger = logging.getLogger(__name__)


class DocumentParser:
    """
    Parse business documents in multiple formats (DOCX, XLSX, TXT, PDF).
    Extracts clean, UTF-8 text for LLM analysis.
    """

    SUPPORTED_FORMATS = {'.docx', '.xlsx', '.txt', '.pdf'}

    def __init__(self, config: Config):
        self.config = config

    def parse(self, file_path: str | Path) -> str:
        """
        Parse a document and extract text.

        Args:
            file_path: Path to document file

        Returns:
            Extracted text as string

        Raises:
            DocumentParseError: If file cannot be parsed
        """
        file_path = Path(file_path)

        if not file_path.exists():
            raise DocumentParseError(
                file_path=str(file_path),
                file_type=file_path.suffix,
                message=f"File not found: {file_path}",
            )

        if not file_path.is_file():
            raise DocumentParseError(
                file_path=str(file_path),
                file_type=file_path.suffix,
                message=f"Path is not a file: {file_path}",
            )

        file_ext = file_path.suffix.lower()
        if file_ext not in self.SUPPORTED_FORMATS:
            raise DocumentParseError(
                file_path=str(file_path),
                file_type=file_ext,
                message=(
                    f"Unsupported file type: {file_ext}. "
                    f"Supported: {', '.join(sorted(self.SUPPORTED_FORMATS))}"
                ),
            )

        try:
            if file_ext == '.docx':
                text = self._parse_docx(file_path)
            elif file_ext == '.xlsx':
                text = self._parse_xlsx(file_path)
            elif file_ext == '.txt':
                text = self._parse_txt(file_path)
            elif file_ext == '.pdf':
                text = self._parse_pdf(file_path)

            # Clean and validate
            text = text.strip()
            if not text:
                raise DocumentParseError(
                    file_path=str(file_path),
                    file_type=file_ext,
                    message="Document is empty or contains no extractable text",
                )

            logger.info(f"Parsed {file_ext} file: {len(text)} characters extracted")
            return text

        except DocumentParseError:
            raise
        except Exception as e:
            raise DocumentParseError(
                file_path=str(file_path),
                file_type=file_ext,
                message=f"Failed to parse {file_ext} file: {str(e)}",
            )

    def _parse_docx(self, file_path: Path) -> str:
        """Extract text from DOCX file, including tables."""
        try:
            doc = DocxDocument(file_path)
        except Exception as e:
            raise DocumentParseError(
                file_path=str(file_path),
                file_type='.docx',
                message=f"Corrupted or invalid DOCX file: {str(e)}",
            )

        text_parts = []

        for para in doc.paragraphs:
            para_text = para.text.strip()
            if para_text:
                text_parts.append(para_text)

        for table in doc.tables:
            for row in table.rows:
                row_cells = [cell.text.strip() for cell in row.cells if cell.text.strip()]
                if row_cells:
                    text_parts.append(" | ".join(row_cells))

        return "\n\n".join(text_parts)

    def _parse_xlsx(self, file_path: Path) -> str:
        """Extract text from XLSX file, one section per sheet."""
        try:
            workbook = openpyxl.load_workbook(file_path, data_only=True)
        except Exception as e:
            raise DocumentParseError(
                file_path=str(file_path),
                file_type='.xlsx',
                message=f"Corrupted or invalid XLSX file: {str(e)}",
            )

        text_parts = []

        for sheet_name in workbook.sheetnames:
            sheet = workbook[sheet_name]
            text_parts.append(f"\n[Sheet: {sheet_name}]")

            for row in sheet.iter_rows(values_only=True):
                cell_values = [str(cell).strip() for cell in row if cell is not None]
                if cell_values:
                    text_parts.append(" | ".join(cell_values))

        return "\n".join(text_parts)

    def _parse_txt(self, file_path: Path) -> str:
        """Extract text from TXT file with encoding fallback."""
        try:
            with open(file_path, 'r', encoding='utf-8') as f:
                return f.read()
        except UnicodeDecodeError:
            pass

        try:
            with open(file_path, 'r', encoding='latin-1') as f:
                text = f.read()
            logger.warning(f"File {file_path} decoded as latin-1 (not UTF-8)")
            return text
        except Exception as e:
            raise DocumentParseError(
                file_path=str(file_path),
                file_type='.txt',
                message=f"Could not decode text file: {str(e)}",
            )

    def _parse_pdf(self, file_path: Path) -> str:
        """Extract text from PDF file, page by page."""
        try:
            text_parts = []
            with pdfplumber.open(file_path) as pdf:
                for page_num, page in enumerate(pdf.pages, 1):
                    try:
                        page_text = page.extract_text()
                        if page_text:
                            text_parts.append(page_text)
                    except Exception as e:
                        logger.warning(
                            f"Failed to extract text from page {page_num}: {str(e)}"
                        )

            if not text_parts:
                raise DocumentParseError(
                    file_path=str(file_path),
                    file_type='.pdf',
                    message="PDF is empty or contains no extractable text",
                )

            return "\n\n".join(text_parts)

        except DocumentParseError:
            raise
        except Exception as e:
            raise DocumentParseError(
                file_path=str(file_path),
                file_type='.pdf',
                message=f"Failed to read PDF file: {str(e)}",
            )


def parse_document(file_path: str) -> str:
    """
    Parse document and extract clean text.

    Args:
        file_path: Path to document file

    Returns:
        Extracted and cleaned text content

    Raises:
        DocumentParseError: If parsing fails
    """
    # TODO: Implement document parsing
    #  1. Detect file type
    #  2. Route to appropriate parser
    #  3. Handle encoding issues
    #  4. Clean and normalize text
    pass
