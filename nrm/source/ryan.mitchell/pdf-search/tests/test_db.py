"""
Unit tests for db.py — SQLite + FTS5 database layer.
Tests schema initialization, CRUD operations, FTS5/LIKE search,
index stats, file metadata, and clear_index.
"""

import pytest
from db import (
    init_db,
    get_connection,
    insert_pages,
    search_fts,
    search_like,
    get_index_stats,
    get_cached_hash,
    delete_file_pages,
    delete_pages,
    clear_index,
    get_all_indexed_files,
    rebuild_fts,
    upsert_file_metadata,
    get_file_metadata,
)


# ─── Schema Initialization ─────────────────────────────────────────────────

class TestInitDb:
    def test_creates_pages_table(self, initialized_db):
        conn = get_connection(initialized_db)
        tables = conn.execute(
            "SELECT name FROM sqlite_master WHERE type='table'"
        ).fetchall()
        table_names = {r["name"] for r in tables}
        conn.close()
        assert "pages" in table_names

    def test_creates_fts_table(self, initialized_db):
        conn = get_connection(initialized_db)
        tables = conn.execute(
            "SELECT name FROM sqlite_master WHERE type='table'"
        ).fetchall()
        table_names = {r["name"] for r in tables}
        conn.close()
        assert "pages_fts" in table_names

    def test_creates_file_metadata_table(self, initialized_db):
        conn = get_connection(initialized_db)
        tables = conn.execute(
            "SELECT name FROM sqlite_master WHERE type='table'"
        ).fetchall()
        table_names = {r["name"] for r in tables}
        conn.close()
        assert "file_metadata" in table_names

    def test_idempotent(self, tmp_db):
        """Calling init_db twice should not raise."""
        init_db(tmp_db)
        init_db(tmp_db)  # should not error

    def test_wal_mode(self, initialized_db):
        conn = get_connection(initialized_db)
        mode = conn.execute("PRAGMA journal_mode").fetchone()[0]
        conn.close()
        assert mode == "wal"


# ─── Insert & Retrieve Pages ───────────────────────────────────────────────

def _make_page(filepath="/test/doc.pdf", page_num=1, text="sample text", file_hash="abc123"):
    return {
        "filename": "doc.pdf",
        "filepath": filepath,
        "file_hash": file_hash,
        "page_number": page_num,
        "text": text,
        "extraction_method": "text",
    }


class TestInsertPages:
    def test_insert_and_count(self, initialized_db):
        pages = [_make_page(page_num=i, text=f"page {i} content") for i in range(1, 4)]
        insert_pages(pages, db_path=initialized_db)

        stats = get_index_stats(initialized_db)
        assert stats["page_count"] == 3
        assert stats["file_count"] == 1

    def test_upsert_replaces_on_conflict(self, initialized_db):
        """INSERT OR REPLACE should update text for same filepath+page_number."""
        insert_pages([_make_page(text="original")], db_path=initialized_db)
        insert_pages([_make_page(text="updated")], db_path=initialized_db)

        conn = get_connection(initialized_db)
        row = conn.execute("SELECT text FROM pages WHERE page_number = 1").fetchone()
        conn.close()
        assert row["text"] == "updated"

    def test_multiple_files(self, initialized_db):
        pages = [
            _make_page(filepath="/a.pdf", page_num=1, text="alpha"),
            _make_page(filepath="/b.pdf", page_num=1, text="beta"),
        ]
        insert_pages(pages, db_path=initialized_db)
        stats = get_index_stats(initialized_db)
        assert stats["file_count"] == 2


# ─── Cached Hash ────────────────────────────────────────────────────────────

class TestGetCachedHash:
    def test_returns_none_when_empty(self, initialized_db):
        assert get_cached_hash("/nonexistent.pdf", initialized_db) is None

    def test_returns_stored_hash(self, initialized_db):
        insert_pages([_make_page(file_hash="sha256hex")], db_path=initialized_db)
        assert get_cached_hash("/test/doc.pdf", initialized_db) == "sha256hex"


# ─── Delete File Pages ─────────────────────────────────────────────────────

class TestDeleteFilePages:
    def test_deletes_all_pages_for_file(self, initialized_db):
        pages = [_make_page(page_num=i) for i in range(1, 4)]
        insert_pages(pages, db_path=initialized_db)
        assert get_index_stats(initialized_db)["page_count"] == 3

        delete_file_pages("/test/doc.pdf", initialized_db)
        assert get_index_stats(initialized_db)["page_count"] == 0

    def test_does_not_affect_other_files(self, initialized_db):
        insert_pages([
            _make_page(filepath="/a.pdf", text="alpha"),
            _make_page(filepath="/b.pdf", text="beta"),
        ], db_path=initialized_db)

        delete_file_pages("/a.pdf", initialized_db)
        stats = get_index_stats(initialized_db)
        assert stats["file_count"] == 1
        assert stats["page_count"] == 1


# ─── Clear Index ────────────────────────────────────────────────────────────

class TestClearIndex:
    def test_clears_all_data(self, initialized_db):
        insert_pages([_make_page(text="something")], db_path=initialized_db)
        upsert_file_metadata("/test/doc.pdf", "doc.pdf", {"project_name": "Test"}, initialized_db)

        clear_index(initialized_db)

        stats = get_index_stats(initialized_db)
        assert stats["page_count"] == 0
        assert stats["file_count"] == 0
        assert get_file_metadata("/test/doc.pdf", initialized_db) is None


# ─── FTS5 Search ────────────────────────────────────────────────────────────

class TestSearchFts:
    @pytest.fixture(autouse=True)
    def seed_data(self, initialized_db):
        self.db = initialized_db
        pages = [
            _make_page(filepath="/contracts/alpha.pdf", page_num=1,
                       text="The boiler replacement project at Guymon plant is approved"),
            _make_page(filepath="/contracts/alpha.pdf", page_num=2,
                       text="Total contract value is one million dollars for boiler equipment"),
            _make_page(filepath="/contracts/beta.pdf", page_num=1,
                       text="Invoice for conveyor maintenance at St Joseph facility"),
        ]
        insert_pages(pages, db_path=initialized_db)

    def test_simple_term(self):
        results = search_fts("boiler", db_path=self.db)
        assert len(results) == 2

    def test_returns_snippets(self):
        results = search_fts("boiler", db_path=self.db)
        assert all("snippet" in r for r in results)

    def test_phrase_query(self):
        results = search_fts('"boiler replacement"', db_path=self.db)
        assert len(results) == 1

    def test_no_results(self):
        results = search_fts("nonexistent_xyz", db_path=self.db)
        assert len(results) == 0

    def test_boolean_and(self):
        results = search_fts("boiler AND approved", db_path=self.db)
        assert len(results) == 1

    def test_prefix_query(self):
        # Note: Porter stemmer transforms tokens before prefix matching,
        # so the prefix must match the stemmed form.  "mainten*" matches
        # "maintenance" because Porter stems it to "mainten".
        results = search_fts("mainten*", db_path=self.db)
        assert len(results) >= 1

    def test_exclude_terms(self):
        results = search_fts("boiler", db_path=self.db, exclude_terms=["approved"])
        # Should exclude page 1 of alpha.pdf (contains "approved"), keep page 2
        assert len(results) == 1
        assert results[0]["page_number"] == 2

    def test_invalid_syntax_fallback(self):
        """Invalid FTS5 syntax should fall back to phrase search, not crash."""
        results = search_fts("(((invalid", db_path=self.db)
        assert isinstance(results, list)

    def test_limit(self):
        results = search_fts("boiler", db_path=self.db, limit=1)
        assert len(results) == 1


# ─── LIKE Search ────────────────────────────────────────────────────────────

class TestSearchLike:
    @pytest.fixture(autouse=True)
    def seed_data(self, initialized_db):
        self.db = initialized_db
        pages = [
            _make_page(filepath="/doc1.pdf", page_num=1,
                       text="BOILER Replacement Project approved by management"),
            _make_page(filepath="/doc2.pdf", page_num=1,
                       text="conveyor inspection results summary"),
        ]
        insert_pages(pages, db_path=initialized_db)

    def test_case_insensitive_default(self):
        results = search_like("boiler", db_path=self.db)
        assert len(results) == 1

    def test_case_sensitive(self):
        results = search_like("BOILER", case_sensitive=True, db_path=self.db)
        assert len(results) == 1
        results = search_like("boiler", case_sensitive=True, db_path=self.db)
        assert len(results) == 0

    def test_snippet_has_mark_tag(self):
        results = search_like("boiler", db_path=self.db)
        assert len(results) == 1
        assert "<mark>" in results[0]["snippet"]

    def test_exclude_terms(self):
        results = search_like("project", db_path=self.db, exclude_terms=["approved"])
        # "approved" appears alongside "Project" in doc1 → should be excluded
        assert len(results) == 0

    def test_no_results(self):
        results = search_like("nonexistent_xyz", db_path=self.db)
        assert len(results) == 0

    def test_limit(self):
        results = search_like("e", db_path=self.db, limit=1)
        assert len(results) <= 1


# ─── Index Stats ────────────────────────────────────────────────────────────

class TestGetIndexStats:
    def test_empty_db(self, initialized_db):
        stats = get_index_stats(initialized_db)
        assert stats["file_count"] == 0
        assert stats["page_count"] == 0
        assert stats["last_indexed"] is None

    def test_after_insert(self, initialized_db):
        insert_pages([_make_page()], db_path=initialized_db)
        stats = get_index_stats(initialized_db)
        assert stats["file_count"] == 1
        assert stats["page_count"] == 1
        assert stats["last_indexed"] is not None


# ─── Get All Indexed Files ─────────────────────────────────────────────────

class TestGetAllIndexedFiles:
    def test_empty(self, initialized_db):
        assert get_all_indexed_files(initialized_db) == []

    def test_returns_distinct_files(self, initialized_db):
        pages = [
            _make_page(filepath="/a.pdf", page_num=1),
            _make_page(filepath="/a.pdf", page_num=2),
            _make_page(filepath="/b.pdf", page_num=1),
        ]
        insert_pages(pages, db_path=initialized_db)
        files = get_all_indexed_files(initialized_db)
        assert len(files) == 2


# ─── Rebuild FTS ────────────────────────────────────────────────────────────

class TestRebuildFts:
    def test_rebuild_does_not_error(self, initialized_db):
        insert_pages([_make_page(text="testword")], db_path=initialized_db)
        rebuild_fts(initialized_db)  # should not raise
        # Verify search still works after rebuild
        results = search_fts("testword", db_path=initialized_db)
        assert len(results) == 1


# ─── File Metadata ──────────────────────────────────────────────────────────

class TestFileMetadata:
    def test_upsert_and_get(self, initialized_db):
        meta = {
            "project_name": "Boiler Replacement",
            "description": "Replace boilers in Building 4",
            "location": "Guymon, OK",
            "costs": [{"amount": "$1,250,000.00", "description": "Total"}],
        }
        upsert_file_metadata("/test/doc.pdf", "doc.pdf", meta, initialized_db)
        retrieved = get_file_metadata("/test/doc.pdf", initialized_db)

        assert retrieved is not None
        assert retrieved["project_name"] == "Boiler Replacement"
        assert retrieved["location"] == "Guymon, OK"
        assert len(retrieved["costs"]) == 1
        assert retrieved["costs"][0]["amount"] == "$1,250,000.00"

    def test_returns_none_for_missing(self, initialized_db):
        assert get_file_metadata("/nonexistent.pdf", initialized_db) is None

    def test_upsert_updates_existing(self, initialized_db):
        upsert_file_metadata("/x.pdf", "x.pdf", {"project_name": "Old"}, initialized_db)
        upsert_file_metadata("/x.pdf", "x.pdf", {"project_name": "New"}, initialized_db)
        meta = get_file_metadata("/x.pdf", initialized_db)
        assert meta["project_name"] == "New"

    def test_delete_file_pages_also_deletes_metadata(self, initialized_db):
        upsert_file_metadata("/del.pdf", "del.pdf", {"project_name": "Gone"}, initialized_db)
        delete_file_pages("/del.pdf", initialized_db)
        assert get_file_metadata("/del.pdf", initialized_db) is None


# ─── delete_pages (selective page removal) ──────────────────────────────────

class TestDeletePages:
    def test_delete_single_page(self, initialized_db):
        """Deleting a single page removes only that page."""
        insert_pages([
            {"filename": "a.pdf", "filepath": "/a.pdf", "file_hash": "h1",
             "page_number": 1, "text": "page one", "extraction_method": "text",
             "extracted_at": "2025-01-01"},
            {"filename": "a.pdf", "filepath": "/a.pdf", "file_hash": "h1",
             "page_number": 2, "text": "page two", "extraction_method": "text",
             "extracted_at": "2025-01-01"},
        ], initialized_db)
        removed = delete_pages([("/a.pdf", 1)], initialized_db)
        assert removed == 1
        conn = get_connection(initialized_db)
        remaining = conn.execute(
            "SELECT COUNT(*) FROM pages WHERE filepath = '/a.pdf'"
        ).fetchone()[0]
        conn.close()
        assert remaining == 1  # page 2 still there

    def test_delete_multiple_pages(self, initialized_db):
        """Deleting multiple pages from different files."""
        insert_pages([
            {"filename": "a.pdf", "filepath": "/a.pdf", "file_hash": "h1",
             "page_number": 1, "text": "alpha", "extraction_method": "text",
             "extracted_at": "2025-01-01"},
            {"filename": "b.pdf", "filepath": "/b.pdf", "file_hash": "h2",
             "page_number": 1, "text": "beta", "extraction_method": "text",
             "extracted_at": "2025-01-01"},
        ], initialized_db)
        removed = delete_pages([("/a.pdf", 1), ("/b.pdf", 1)], initialized_db)
        assert removed == 2

    def test_delete_last_page_removes_metadata(self, initialized_db):
        """When all pages of a file are removed, its metadata is cleaned up too."""
        insert_pages([
            {"filename": "c.pdf", "filepath": "/c.pdf", "file_hash": "h3",
             "page_number": 1, "text": "only page", "extraction_method": "text",
             "extracted_at": "2025-01-01"},
        ], initialized_db)
        upsert_file_metadata("/c.pdf", "c.pdf", {"project_name": "X"}, initialized_db)
        removed = delete_pages([("/c.pdf", 1)], initialized_db)
        assert removed == 1
        assert get_file_metadata("/c.pdf", initialized_db) is None

    def test_delete_nonexistent_page(self, initialized_db):
        """Deleting a page that doesn't exist returns 0."""
        removed = delete_pages([("/nonexistent.pdf", 99)], initialized_db)
        assert removed == 0

    def test_delete_empty_list(self, initialized_db):
        """Empty list returns 0 without errors."""
        removed = delete_pages([], initialized_db)
        assert removed == 0
