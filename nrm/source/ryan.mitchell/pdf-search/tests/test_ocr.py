"""
Unit tests for ocr.py — Tesseract OCR availability detection.
Actual OCR extraction tests only run when Tesseract is installed.
"""

import pytest
from ocr import is_tesseract_available, ocr_from_image_bytes


class TestTesseractAvailability:
    def test_returns_bool(self):
        result = is_tesseract_available()
        assert isinstance(result, bool)


@pytest.mark.skipif(
    not is_tesseract_available(),
    reason="Tesseract OCR not installed — skipping OCR extraction tests",
)
class TestOcrExtraction:
    def test_ocr_from_blank_image(self):
        """OCR on a blank image should return empty or near-empty string."""
        from PIL import Image
        import io

        img = Image.new("RGB", (200, 50), color="white")
        buf = io.BytesIO()
        img.save(buf, format="PNG")
        text = ocr_from_image_bytes(buf.getvalue())
        assert isinstance(text, str)

    def test_ocr_from_text_image(self):
        """OCR on an image with clear text should extract that text."""
        from PIL import Image, ImageDraw, ImageFont
        import io

        img = Image.new("RGB", (400, 60), color="white")
        draw = ImageDraw.Draw(img)
        draw.text((10, 10), "Hello OCR Test", fill="black")
        buf = io.BytesIO()
        img.save(buf, format="PNG")

        text = ocr_from_image_bytes(buf.getvalue())
        assert "Hello" in text or "OCR" in text or "Test" in text
