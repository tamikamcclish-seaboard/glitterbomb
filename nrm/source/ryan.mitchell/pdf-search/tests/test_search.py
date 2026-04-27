"""
Unit tests for search.py — query sanitization and result grouping.
Plus integration tests for the search() orchestration function.
"""

import pytest
from search import sanitize_fts_query, group_results, search


# ─── sanitize_fts_query (pure unit tests) ───────────────────────────────────

class TestSanitizeFtsQuery:
    def test_empty_string(self):
        assert sanitize_fts_query("") == ""

    def test_single_word_passthrough(self):
        assert sanitize_fts_query("boiler") == "boiler"

    def test_multi_word_becomes_phrase(self):
        """Multi-word queries without FTS operators become quoted phrases."""
        result = sanitize_fts_query("boiler replacement")
        assert result == '"boiler replacement"'

    def test_preserves_and_operator(self):
        result = sanitize_fts_query("boiler AND replacement")
        assert "AND" in result
        assert result == "boiler AND replacement"

    def test_preserves_or_operator(self):
        result = sanitize_fts_query("invoice OR receipt")
        assert result == "invoice OR receipt"

    def test_preserves_not_operator(self):
        result = sanitize_fts_query("invoice NOT draft")
        assert result == "invoice NOT draft"

    def test_preserves_quoted_phrase(self):
        result = sanitize_fts_query('"purchase order"')
        assert result == '"purchase order"'

    def test_preserves_prefix_wildcard(self):
        result = sanitize_fts_query("approv*")
        assert result == "approv*"

    def test_preserves_near(self):
        result = sanitize_fts_query("NEAR(invoice approved, 5)")
        assert "NEAR" in result

    def test_strips_whitespace(self):
        assert sanitize_fts_query("  boiler  ") == "boiler"


# ─── group_results (pure unit tests) ────────────────────────────────────────

class TestGroupResults:
    def test_empty_results(self):
        grouped = group_results("test", [])
        assert grouped["total_matches"] == 0
        assert grouped["total_files"] == 0
        assert grouped["results"] == []
        assert grouped["query"] == "test"

    def test_single_file_single_match(self):
        raw = [
            {"filepath": "/a.pdf", "filename": "a.pdf", "page_number": 1,
             "snippet": "test", "extraction_method": "text", "rank": -1.0},
        ]
        grouped = group_results("test", raw)
        assert grouped["total_matches"] == 1
        assert grouped["total_files"] == 1
        assert grouped["results"][0]["match_count"] == 1

    def test_groups_by_file(self):
        raw = [
            {"filepath": "/a.pdf", "filename": "a.pdf", "page_number": 1,
             "snippet": "s1", "extraction_method": "text", "rank": -1.0},
            {"filepath": "/a.pdf", "filename": "a.pdf", "page_number": 3,
             "snippet": "s2", "extraction_method": "text", "rank": -1.0},
            {"filepath": "/b.pdf", "filename": "b.pdf", "page_number": 2,
             "snippet": "s3", "extraction_method": "text", "rank": -1.0},
        ]
        grouped = group_results("q", raw)
        assert grouped["total_files"] == 2
        assert grouped["total_matches"] == 3

    def test_sorted_by_match_count_desc(self):
        raw = [
            {"filepath": "/b.pdf", "filename": "b.pdf", "page_number": 1,
             "snippet": "", "extraction_method": "text", "rank": 0},
            {"filepath": "/a.pdf", "filename": "a.pdf", "page_number": 1,
             "snippet": "", "extraction_method": "text", "rank": 0},
            {"filepath": "/a.pdf", "filename": "a.pdf", "page_number": 2,
             "snippet": "", "extraction_method": "text", "rank": 0},
        ]
        grouped = group_results("q", raw)
        assert grouped["results"][0]["filepath"] == "/a.pdf"  # 2 matches
        assert grouped["results"][1]["filepath"] == "/b.pdf"  # 1 match

    def test_matches_sorted_by_page_number(self):
        raw = [
            {"filepath": "/a.pdf", "filename": "a.pdf", "page_number": 5,
             "snippet": "", "extraction_method": "text", "rank": 0},
            {"filepath": "/a.pdf", "filename": "a.pdf", "page_number": 1,
             "snippet": "", "extraction_method": "text", "rank": 0},
            {"filepath": "/a.pdf", "filename": "a.pdf", "page_number": 3,
             "snippet": "", "extraction_method": "text", "rank": 0},
        ]
        grouped = group_results("q", raw)
        pages = [m["page_number"] for m in grouped["results"][0]["matches"]]
        assert pages == [1, 3, 5]


# ─── search() integration tests (needs DB) ─────────────────────────────────

class TestSearchIntegration:
    @pytest.fixture(autouse=True)
    def seed(self, initialized_db):
        from db import insert_pages
        self.db = initialized_db
        pages = [
            {"filename": "alpha.pdf", "filepath": "/alpha.pdf", "file_hash": "h1",
             "page_number": 1, "text": "boiler replacement project approved",
             "extraction_method": "text"},
            {"filename": "alpha.pdf", "filepath": "/alpha.pdf", "file_hash": "h1",
             "page_number": 2, "text": "equipment specifications for the boiler",
             "extraction_method": "text"},
            {"filename": "beta.pdf", "filepath": "/beta.pdf", "file_hash": "h2",
             "page_number": 1, "text": "conveyor maintenance schedule",
             "extraction_method": "text"},
        ]
        insert_pages(pages, db_path=initialized_db)

    def test_fulltext_mode(self):
        result = search("boiler", mode="fulltext", db_path=self.db)
        assert result["total_matches"] == 2
        assert result["total_files"] == 1

    def test_substring_mode(self):
        result = search("boiler", mode="substring", db_path=self.db)
        assert result["total_matches"] == 2

    def test_empty_query_returns_zero(self):
        result = search("", mode="fulltext", db_path=self.db)
        assert result["total_matches"] == 0

    def test_exclude_filter(self):
        result = search("boiler", mode="fulltext", exclude="approved", db_path=self.db)
        # Page 1 has "approved" → excluded; page 2 survives
        assert result["total_matches"] == 1

    def test_limit_respected(self):
        result = search("boiler", mode="fulltext", limit=1, db_path=self.db)
        assert result["total_matches"] <= 1

    def test_result_structure(self):
        result = search("conveyor", mode="fulltext", db_path=self.db)
        assert "query" in result
        assert "total_matches" in result
        assert "total_files" in result
        assert "results" in result
        assert isinstance(result["results"], list)
        if result["results"]:
            group = result["results"][0]
            assert "filename" in group
            assert "filepath" in group
            assert "match_count" in group
            assert "matches" in group
