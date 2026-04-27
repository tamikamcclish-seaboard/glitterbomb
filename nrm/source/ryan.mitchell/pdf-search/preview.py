"""
PDF page preview module.
Renders PDF pages as images with optional search term highlighting.
"""

import io
import logging
from typing import Optional

import fitz  # PyMuPDF

logger = logging.getLogger(__name__)

# DPI for preview rendering (150 = good balance of quality and speed)
PREVIEW_DPI = 150


def render_page(
    filepath: str,
    page_number: int,
    highlight_term: Optional[str] = None,
    dpi: int = PREVIEW_DPI,
) -> Optional[bytes]:
    """
    Render a specific page of a PDF as a PNG image.

    Args:
        filepath: Path to the PDF file.
        page_number: 1-indexed page number.
        highlight_term: Optional search term to highlight on the page.
        dpi: Rendering resolution.

    Returns:
        PNG image bytes, or None if rendering fails.
    """
    try:
        doc = fitz.open(filepath)
    except Exception as e:
        logger.error(f"Failed to open PDF '{filepath}': {e}")
        return None

    try:
        if page_number < 1 or page_number > len(doc):
            logger.error(
                f"Page {page_number} out of range (1-{len(doc)}) for '{filepath}'"
            )
            return None

        page = doc[page_number - 1]  # Convert to 0-indexed

        # Highlight search term if provided
        if highlight_term:
            _add_highlights(page, highlight_term)

        # Render page to pixmap
        mat = fitz.Matrix(dpi / 72, dpi / 72)
        pixmap = page.get_pixmap(matrix=mat, alpha=False)

        # Convert to PNG bytes
        return pixmap.tobytes("png")

    except Exception as e:
        logger.error(f"Failed to render page {page_number} of '{filepath}': {e}")
        return None
    finally:
        doc.close()


def _add_highlights(page: fitz.Page, term: str) -> None:
    """
    Add yellow highlight annotations to all instances of a search term on a page.

    Args:
        page: The PyMuPDF page object.
        term: The search term to highlight.
    """
    # Search for the term on the page (case-insensitive)
    matches = page.search_for(term, quads=True)

    if not matches:
        # Try searching for individual words if phrase not found
        words = term.strip().split()
        if len(words) > 1:
            for word in words:
                if len(word) >= 3:  # Skip very short words
                    matches.extend(page.search_for(word, quads=True))

    for quad in matches:
        try:
            annot = page.add_highlight_annot(quad)
            # Set highlight color to yellow
            annot.set_colors(stroke=(1, 1, 0))  # Yellow
            annot.set_opacity(0.4)
            annot.update()
        except Exception as e:
            logger.debug(f"Failed to add highlight annotation: {e}")


def get_page_count(filepath: str) -> int:
    """Get the total number of pages in a PDF."""
    try:
        doc = fitz.open(filepath)
        count = len(doc)
        doc.close()
        return count
    except Exception as e:
        logger.error(f"Failed to get page count for '{filepath}': {e}")
        return 0


def render_page_thumbnail(
    filepath: str,
    page_number: int,
    max_width: int = 300,
) -> Optional[bytes]:
    """
    Render a small thumbnail of a PDF page.

    Args:
        filepath: Path to the PDF file.
        page_number: 1-indexed page number.
        max_width: Maximum width in pixels.

    Returns:
        PNG image bytes, or None if rendering fails.
    """
    try:
        doc = fitz.open(filepath)
        if page_number < 1 or page_number > len(doc):
            doc.close()
            return None

        page = doc[page_number - 1]

        # Calculate scale to fit max_width
        page_width = page.rect.width
        scale = max_width / page_width if page_width > 0 else 1.0
        mat = fitz.Matrix(scale, scale)

        pixmap = page.get_pixmap(matrix=mat, alpha=False)
        png_bytes = pixmap.tobytes("png")
        doc.close()
        return png_bytes

    except Exception as e:
        logger.error(f"Failed to render thumbnail: {e}")
        return None
