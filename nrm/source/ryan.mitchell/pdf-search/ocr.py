"""
OCR module for extracting text from scanned/image-based PDF pages.
Uses Tesseract OCR via pytesseract.
"""

import io
import os
import logging
from PIL import Image

try:
    import pytesseract
    # Auto-detect Tesseract in common Windows install locations
    _common_paths = [
        r"C:\Program Files\Tesseract-OCR\tesseract.exe",
        r"C:\Program Files (x86)\Tesseract-OCR\tesseract.exe",
        os.path.expandvars(r"%LOCALAPPDATA%\Programs\Tesseract-OCR\tesseract.exe"),
        os.path.expandvars(r"%LOCALAPPDATA%\Tesseract-OCR\tesseract.exe"),
    ]
    for _path in _common_paths:
        if os.path.isfile(_path):
            pytesseract.pytesseract.tesseract_cmd = _path
            break
except ImportError:
    pytesseract = None

logger = logging.getLogger(__name__)


def is_tesseract_available() -> bool:
    """Check if Tesseract OCR is installed and accessible."""
    if pytesseract is None:
        return False
    try:
        pytesseract.get_tesseract_version()
        return True
    except Exception:
        return False


def ocr_from_pixmap(pixmap) -> str:
    """
    Extract text from a PyMuPDF Pixmap using Tesseract OCR.

    Args:
        pixmap: A fitz.Pixmap object (from page.get_pixmap())

    Returns:
        Extracted text string.
    """
    if pytesseract is None:
        logger.warning("pytesseract is not installed. OCR is unavailable.")
        return ""

    try:
        # Convert pixmap to PIL Image
        img_data = pixmap.tobytes("png")
        image = Image.open(io.BytesIO(img_data))

        # Run OCR with English language
        text = pytesseract.image_to_string(
            image,
            lang="eng",
            config="--psm 1"  # Automatic page segmentation with OSD
        )
        return text.strip()
    except Exception as e:
        logger.error(f"OCR failed: {e}")
        return ""


def ocr_from_image_bytes(image_bytes: bytes) -> str:
    """
    Extract text from raw image bytes using Tesseract OCR.

    Args:
        image_bytes: Raw image bytes (PNG, JPEG, etc.)

    Returns:
        Extracted text string.
    """
    if pytesseract is None:
        logger.warning("pytesseract is not installed. OCR is unavailable.")
        return ""

    try:
        image = Image.open(io.BytesIO(image_bytes))
        text = pytesseract.image_to_string(
            image,
            lang="eng",
            config="--psm 1"
        )
        return text.strip()
    except Exception as e:
        logger.error(f"OCR failed: {e}")
        return ""
