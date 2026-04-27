"""
Integration tests for preview.py — PDF page rendering and highlights.
Requires a real PDF file (provided by test_pdf fixture).
"""

import pytest
from preview import render_page, get_page_count, render_page_thumbnail


class TestGetPageCount:
    def test_returns_correct_count(self, test_pdf):
        assert get_page_count(test_pdf) == 3

    def test_returns_zero_for_missing_file(self):
        assert get_page_count("/nonexistent/fake.pdf") == 0

    def test_returns_zero_for_corrupt_file(self, tmp_path):
        corrupt = tmp_path / "corrupt.pdf"
        corrupt.write_bytes(b"this is not a pdf")
        assert get_page_count(str(corrupt)) == 0


class TestRenderPage:
    def test_renders_valid_page(self, test_pdf):
        img_bytes = render_page(test_pdf, 1)
        assert img_bytes is not None
        assert len(img_bytes) > 100
        # Should be a PNG (starts with PNG signature)
        assert img_bytes[:4] == b'\x89PNG'

    def test_returns_none_for_page_zero(self, test_pdf):
        assert render_page(test_pdf, 0) is None

    def test_returns_none_for_page_out_of_range(self, test_pdf):
        assert render_page(test_pdf, 999) is None

    def test_returns_none_for_missing_file(self):
        assert render_page("/nonexistent.pdf", 1) is None

    def test_highlight_term(self, test_pdf):
        """Rendering with a highlight term should succeed (annotations added)."""
        img_no_highlight = render_page(test_pdf, 1)
        img_with_highlight = render_page(test_pdf, 1, highlight_term="boiler")
        assert img_no_highlight is not None
        assert img_with_highlight is not None
        # Highlighted version should differ (annotations change the bitmap)
        assert img_no_highlight != img_with_highlight

    def test_custom_dpi(self, test_pdf):
        img_low = render_page(test_pdf, 1, dpi=72)
        img_high = render_page(test_pdf, 1, dpi=300)
        assert img_low is not None
        assert img_high is not None
        # Higher DPI should produce larger image data
        assert len(img_high) > len(img_low)

    def test_all_pages_renderable(self, test_pdf):
        for pg in range(1, 4):
            assert render_page(test_pdf, pg) is not None


class TestRenderPageThumbnail:
    def test_produces_png(self, test_pdf):
        thumb = render_page_thumbnail(test_pdf, 1, max_width=200)
        assert thumb is not None
        assert thumb[:4] == b'\x89PNG'

    def test_returns_none_for_bad_page(self, test_pdf):
        assert render_page_thumbnail(test_pdf, 0) is None
        assert render_page_thumbnail(test_pdf, 999) is None

    def test_returns_none_for_bad_file(self):
        assert render_page_thumbnail("/nonexistent.pdf", 1) is None

    def test_smaller_than_full_render(self, test_pdf):
        thumb = render_page_thumbnail(test_pdf, 1, max_width=100)
        full = render_page(test_pdf, 1, dpi=150)
        assert thumb is not None and full is not None
        assert len(thumb) < len(full)
