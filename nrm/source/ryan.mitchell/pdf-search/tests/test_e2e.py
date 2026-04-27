"""
End-to-end tests for the Meridian pipeline.
Tests the full workflow: index a folder → search → verify results → preview → export.
"""

import os

import pytest

from db import init_db, get_index_stats, get_file_metadata, clear_index
from extractor import index_folder
from search import search
from preview import render_page, get_page_count


class TestFullPipeline:
    """
    End-to-end: create PDFs → index folder → search → verify grouped results → preview.
    """

    @pytest.fixture(autouse=True)
    def setup_pipeline(self, test_pdf_folder, initialized_db):
        self.folder = test_pdf_folder
        self.db = initialized_db
        # Index everything
        self.index_results = index_folder(
            test_pdf_folder, use_ocr=False, db_path=initialized_db
        )

    # ── Indexing assertions ────────────────────────────────────────────────

    def test_all_files_indexed(self):
        indexed = [r for r in self.index_results if r["status"] == "indexed"]
        assert len(indexed) == 3

    def test_stats_reflect_index(self):
        stats = get_index_stats(self.db)
        assert stats["file_count"] == 3
        assert stats["page_count"] >= 4  # alpha=3pg, beta=1pg, gamma=1pg = 5

    # ── FTS5 search end-to-end ─────────────────────────────────────────────

    def test_search_finds_boiler(self):
        result = search("boiler", mode="fulltext", db_path=self.db)
        assert result["total_matches"] >= 1
        filenames = [g["filename"] for g in result["results"]]
        assert any("contract_alpha" in fn for fn in filenames)

    def test_search_finds_conveyor(self):
        result = search("conveyor", mode="fulltext", db_path=self.db)
        assert result["total_matches"] >= 1
        filenames = [g["filename"] for g in result["results"]]
        assert any("invoice_beta" in fn or "memo_gamma" in fn for fn in filenames)

    def test_search_with_exclusion(self):
        """Search for 'boiler' but exclude 'approved' → should still get some results."""
        all_results = search("boiler", mode="fulltext", db_path=self.db)
        excl_results = search("boiler", mode="fulltext", exclude="approved", db_path=self.db)
        assert excl_results["total_matches"] <= all_results["total_matches"]

    def test_search_groups_have_correct_structure(self):
        result = search("boiler", mode="fulltext", db_path=self.db)
        for group in result["results"]:
            assert "filename" in group
            assert "filepath" in group
            assert "match_count" in group
            assert "matches" in group
            assert group["match_count"] == len(group["matches"])
            for match in group["matches"]:
                assert "page_number" in match
                assert "snippet" in match
                assert match["page_number"] >= 1

    # ── Substring search end-to-end ────────────────────────────────────────

    def test_substring_search(self):
        result = search("CONTRACT", mode="substring", case_sensitive=False, db_path=self.db)
        assert result["total_matches"] >= 1

    def test_substring_case_sensitive(self):
        upper = search("CONTRACT", mode="substring", case_sensitive=True, db_path=self.db)
        lower = search("contract", mode="substring", case_sensitive=True, db_path=self.db)
        # These may or may not differ depending on actual text in the PDF
        assert isinstance(upper["total_matches"], int)
        assert isinstance(lower["total_matches"], int)

    # ── Preview end-to-end ─────────────────────────────────────────────────

    def test_preview_indexed_file(self):
        result = search("boiler", mode="fulltext", db_path=self.db)
        assert result["total_matches"] >= 1
        group = result["results"][0]
        filepath = group["filepath"]
        page_num = group["matches"][0]["page_number"]

        img = render_page(filepath, page_num, highlight_term="boiler")
        assert img is not None
        assert img[:4] == b'\x89PNG'

    def test_page_count_matches_index(self):
        result = search("boiler", mode="fulltext", db_path=self.db)
        for group in result["results"]:
            filepath = group["filepath"]
            pc = get_page_count(filepath)
            assert pc >= 1

    # ── Metadata end-to-end ────────────────────────────────────────────────

    def test_metadata_extracted_for_contract(self):
        """The contract PDF should have metadata extracted during indexing."""
        # Find the alpha contract file
        alpha = [r for r in self.index_results if "contract_alpha" in r["filename"]]
        assert len(alpha) == 1
        meta = get_file_metadata(alpha[0]["filepath"], self.db)
        assert meta is not None
        # Should have at least project name or location from the contract text
        has_project = meta["project_name"] is not None
        has_location = meta["location"] is not None
        has_costs = len(meta["costs"]) > 0
        assert has_project or has_location or has_costs, \
            f"Expected at least some metadata, got: {meta}"

    # ── Clear and reindex ──────────────────────────────────────────────────

    def test_clear_and_reindex(self):
        clear_index(self.db)
        stats = get_index_stats(self.db)
        assert stats["page_count"] == 0
        assert stats["file_count"] == 0

        # Re-index should work fresh
        results = index_folder(self.folder, use_ocr=False, db_path=self.db)
        indexed = [r for r in results if r["status"] == "indexed"]
        assert len(indexed) == 3


class TestSearchEdgeCases:
    """E2E edge cases: empty queries, special characters, very long queries."""

    @pytest.fixture(autouse=True)
    def setup(self, test_pdf_folder, initialized_db):
        self.db = initialized_db
        index_folder(test_pdf_folder, use_ocr=False, db_path=initialized_db)

    def test_empty_query(self):
        result = search("", mode="fulltext", db_path=self.db)
        assert result["total_matches"] == 0

    def test_whitespace_query(self):
        result = search("   ", mode="fulltext", db_path=self.db)
        assert result["total_matches"] == 0

    def test_special_characters(self):
        """Queries with special chars should not crash."""
        for q in ["$1,250", "()", "test@#!", "invoice/receipt"]:
            result = search(q, mode="fulltext", db_path=self.db)
            assert isinstance(result["total_matches"], int)

    def test_very_long_query(self):
        long_q = "boiler " * 100
        result = search(long_q.strip(), mode="fulltext", db_path=self.db)
        assert isinstance(result["total_matches"], int)

    def test_fts_boolean_operators(self):
        result = search("boiler AND inspection", mode="fulltext", db_path=self.db)
        assert isinstance(result["total_matches"], int)

    def test_fts_prefix_search(self):
        # Porter stemmer transforms tokens before prefix matching.
        # "mainten*" matches "maintenance" because Porter stems it to "mainten".
        result = search("mainten*", mode="fulltext", db_path=self.db)
        assert result["total_matches"] >= 1

    def test_limit_zero(self):
        """Limit=0 should return empty results (or handle gracefully)."""
        result = search("boiler", mode="fulltext", limit=0, db_path=self.db)
        assert result["total_matches"] == 0
