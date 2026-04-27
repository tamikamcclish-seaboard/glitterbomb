"""
SQLite + FTS5 database layer for PDF text caching and full-text search.
"""

import html as _html
import sqlite3
import os
from datetime import datetime
from typing import Optional


DB_PATH = os.environ.get(
    "MERIDIAN_DB_PATH",
    os.path.join(os.path.dirname(__file__), "meridian.db"),
)


def get_connection(db_path: str = DB_PATH) -> sqlite3.Connection:
    """Get a database connection with WAL mode for concurrency."""
    conn = sqlite3.connect(db_path)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA journal_mode=WAL")
    conn.execute("PRAGMA foreign_keys=ON")
    return conn


def init_db(db_path: str = DB_PATH) -> None:
    """Initialize the database schema including FTS5 virtual table."""
    conn = get_connection(db_path)
    try:
        conn.executescript("""
            CREATE TABLE IF NOT EXISTS pages (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                filename TEXT NOT NULL,
                filepath TEXT NOT NULL,
                file_hash TEXT NOT NULL,
                page_number INTEGER NOT NULL,
                text TEXT NOT NULL DEFAULT '',
                extraction_method TEXT NOT NULL DEFAULT 'text',
                extracted_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
                UNIQUE(filepath, page_number)
            );

            CREATE INDEX IF NOT EXISTS idx_pages_filepath ON pages(filepath);
            CREATE INDEX IF NOT EXISTS idx_pages_file_hash ON pages(file_hash);
            CREATE TABLE IF NOT EXISTS file_metadata (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                filepath TEXT NOT NULL UNIQUE,
                filename TEXT NOT NULL,
                project_name TEXT,
                description TEXT,
                location TEXT,
                costs_json TEXT NOT NULL DEFAULT '[]',
                extracted_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
            );        """)

        # Check if FTS5 table exists
        cursor = conn.execute(
            "SELECT name FROM sqlite_master WHERE type='table' AND name='pages_fts'"
        )
        if cursor.fetchone() is None:
            conn.executescript("""
                CREATE VIRTUAL TABLE pages_fts USING fts5(
                    text,
                    content=pages,
                    content_rowid=id,
                    tokenize='porter unicode61'
                );

                -- Triggers to keep FTS in sync with content table
                CREATE TRIGGER IF NOT EXISTS pages_ai AFTER INSERT ON pages BEGIN
                    INSERT INTO pages_fts(rowid, text) VALUES (new.id, new.text);
                END;

                CREATE TRIGGER IF NOT EXISTS pages_ad AFTER DELETE ON pages BEGIN
                    INSERT INTO pages_fts(pages_fts, rowid, text) VALUES('delete', old.id, old.text);
                END;

                CREATE TRIGGER IF NOT EXISTS pages_au AFTER UPDATE ON pages BEGIN
                    INSERT INTO pages_fts(pages_fts, rowid, text) VALUES('delete', old.id, old.text);
                    INSERT INTO pages_fts(rowid, text) VALUES (new.id, new.text);
                END;
            """)

        conn.commit()
    finally:
        conn.close()


def get_cached_hash(filepath: str, db_path: str = DB_PATH) -> Optional[str]:
    """Get the stored file hash for a given filepath, or None if not cached."""
    conn = get_connection(db_path)
    try:
        cursor = conn.execute(
            "SELECT file_hash FROM pages WHERE filepath = ? LIMIT 1",
            (filepath,)
        )
        row = cursor.fetchone()
        return row["file_hash"] if row else None
    finally:
        conn.close()


def delete_file_pages(filepath: str, db_path: str = DB_PATH) -> None:
    """Delete all cached pages and metadata for a given file (triggers will clean FTS)."""
    conn = get_connection(db_path)
    try:
        conn.execute("DELETE FROM pages WHERE filepath = ?", (filepath,))
        conn.execute("DELETE FROM file_metadata WHERE filepath = ?", (filepath,))
        conn.commit()
    finally:
        conn.close()


def delete_pages(page_refs: list[tuple[str, int]], db_path: str = DB_PATH) -> int:
    """
    Delete specific pages from the index by (filepath, page_number) pairs.
    Returns the number of pages deleted.
    If a file has no remaining pages after deletion, its metadata is also removed.
    """
    if not page_refs:
        return 0
    conn = get_connection(db_path)
    try:
        deleted = 0
        affected_files: set[str] = set()
        for filepath, page_number in page_refs:
            cursor = conn.execute(
                "DELETE FROM pages WHERE filepath = ? AND page_number = ?",
                (filepath, page_number),
            )
            deleted += cursor.rowcount
            affected_files.add(filepath)
        # Clean up metadata for files with no remaining pages
        for fp in affected_files:
            remaining = conn.execute(
                "SELECT COUNT(*) FROM pages WHERE filepath = ?", (fp,)
            ).fetchone()[0]
            if remaining == 0:
                conn.execute("DELETE FROM file_metadata WHERE filepath = ?", (fp,))
        conn.commit()
        return deleted
    finally:
        conn.close()


def clear_index(db_path: str = DB_PATH) -> None:
    """Delete ALL indexed pages, FTS data, and file metadata."""
    conn = get_connection(db_path)
    try:
        conn.execute("DELETE FROM pages")
        conn.execute("DELETE FROM file_metadata")
        conn.execute("DELETE FROM pages_fts")
        conn.commit()
        conn.execute("VACUUM")
    finally:
        conn.close()


def insert_pages(pages: list[dict], db_path: str = DB_PATH) -> None:
    """
    Insert extracted page records into the database.
    Each dict should have: filename, filepath, file_hash, page_number, text, extraction_method
    """
    conn = get_connection(db_path)
    try:
        conn.executemany(
            """
            INSERT OR REPLACE INTO pages (filename, filepath, file_hash, page_number, text, extraction_method, extracted_at)
            VALUES (:filename, :filepath, :file_hash, :page_number, :text, :extraction_method, :extracted_at)
            """,
            [
                {
                    **page,
                    "extracted_at": datetime.now().isoformat()
                }
                for page in pages
            ]
        )
        conn.commit()
    finally:
        conn.close()


# ─── Snippet Sanitization ───────────────────────────────────────────────────

_MARK_OPEN_PLACEHOLDER = "\x00MARK_OPEN\x00"
_MARK_CLOSE_PLACEHOLDER = "\x00MARK_CLOSE\x00"


def _sanitize_snippet(snippet: str) -> str:
    """HTML-escape a snippet while preserving <mark> highlight tags."""
    s = snippet.replace("<mark>", _MARK_OPEN_PLACEHOLDER)
    s = s.replace("</mark>", _MARK_CLOSE_PLACEHOLDER)
    s = _html.escape(s)
    s = s.replace(_MARK_OPEN_PLACEHOLDER, "<mark>")
    s = s.replace(_MARK_CLOSE_PLACEHOLDER, "</mark>")
    return s


def search_fts(
    query: str,
    db_path: str = DB_PATH,
    limit: int = 500,
    exclude_terms: Optional[list[str]] = None,
) -> list[dict]:
    """
    Search the FTS5 index. Returns matches with snippets and relevance ranking.

    Supports FTS5 query syntax:
        - Simple terms: invoice
        - Phrases: "purchase order"
        - Boolean: invoice AND approved
        - Prefix: approv*

    Args:
        exclude_terms: Optional list of phrases to exclude via FTS5 NOT.
    """
    # Append NOT clauses for each exclusion term
    fts_query = query
    if exclude_terms:
        for term in exclude_terms:
            escaped = term.replace('"', '""')
            fts_query = f'({fts_query}) NOT "{escaped}"'

    conn = get_connection(db_path)
    try:
        cursor = conn.execute(
            """
            SELECT
                p.id,
                p.filename,
                p.filepath,
                p.page_number,
                p.extraction_method,
                snippet(pages_fts, 0, '<mark>', '</mark>', '...', 40) AS snippet,
                pages_fts.rank
            FROM pages_fts
            JOIN pages p ON p.id = pages_fts.rowid
            WHERE pages_fts MATCH ?
            ORDER BY pages_fts.rank
            LIMIT ?
            """,
            (fts_query, limit)
        )
        results = [dict(row) for row in cursor.fetchall()]
        for r in results:
            if r.get("snippet"):
                r["snippet"] = _sanitize_snippet(r["snippet"])
        return results
    except sqlite3.OperationalError as e:
        # Handle invalid FTS5 query syntax gracefully
        if "fts5: syntax error" in str(e).lower():
            # Fall back to quoting the whole query as a phrase
            return search_fts(f'"{query}"', db_path, limit, exclude_terms=exclude_terms)
        raise
    finally:
        conn.close()


def search_like(
    query: str,
    case_sensitive: bool = False,
    db_path: str = DB_PATH,
    limit: int = 500,
    exclude_terms: Optional[list[str]] = None,
) -> list[dict]:
    """
    Fallback substring search using LIKE (for when FTS5 syntax isn't desired).

    Args:
        exclude_terms: Optional list of phrases to exclude via NOT LIKE.
    """
    conn = get_connection(db_path)
    try:
        if case_sensitive:
            conn.execute("PRAGMA case_sensitive_like = ON")
        else:
            conn.execute("PRAGMA case_sensitive_like = OFF")

        # Build WHERE clause with optional exclusions
        conditions = ["text LIKE ?"]
        params: list[str] = [f"%{query}%"]
        if exclude_terms:
            for term in exclude_terms:
                conditions.append("text NOT LIKE ?")
                params.append(f"%{term}%")
        where_clause = " AND ".join(conditions)

        cursor = conn.execute(
            f"""
            SELECT
                id, filename, filepath, page_number, text, extraction_method
            FROM pages
            WHERE {where_clause}
            LIMIT ?
            """,
            (*params, limit)
        )
        results = []
        for row in cursor.fetchall():
            row_dict = dict(row)
            # Build a snippet manually
            text = row_dict.pop("text", "")
            lower_text = text if case_sensitive else text.lower()
            lower_query = query if case_sensitive else query.lower()
            idx = lower_text.find(lower_query)
            if idx >= 0:
                start = max(0, idx - 80)
                end = min(len(text), idx + len(query) + 80)
                snippet = text[start:end]
                # Wrap match in <mark> tags
                match_start = idx - start
                snippet = (
                    snippet[:match_start]
                    + "<mark>"
                    + snippet[match_start:match_start + len(query)]
                    + "</mark>"
                    + snippet[match_start + len(query):]
                )
                if start > 0:
                    snippet = "..." + snippet
                if end < len(text):
                    snippet = snippet + "..."
                row_dict["snippet"] = _sanitize_snippet(snippet)
            else:
                row_dict["snippet"] = ""
            row_dict["rank"] = 0
            results.append(row_dict)

        return results
    finally:
        conn.close()


def get_index_stats(db_path: str = DB_PATH) -> dict:
    """Get statistics about the current index."""
    conn = get_connection(db_path)
    try:
        file_count = conn.execute(
            "SELECT COUNT(DISTINCT filepath) FROM pages"
        ).fetchone()[0]
        page_count = conn.execute(
            "SELECT COUNT(*) FROM pages"
        ).fetchone()[0]
        last_indexed = conn.execute(
            "SELECT MAX(extracted_at) FROM pages"
        ).fetchone()[0]
        return {
            "file_count": file_count,
            "page_count": page_count,
            "last_indexed": last_indexed
        }
    finally:
        conn.close()


def get_all_indexed_files(db_path: str = DB_PATH) -> list[dict]:
    """Get a list of all indexed files with their hashes."""
    conn = get_connection(db_path)
    try:
        cursor = conn.execute(
            """
            SELECT DISTINCT filepath, filename, file_hash
            FROM pages
            ORDER BY filename
            """
        )
        return [dict(row) for row in cursor.fetchall()]
    finally:
        conn.close()


def rebuild_fts(db_path: str = DB_PATH) -> None:
    """Rebuild the FTS5 index from scratch (useful after bulk operations)."""
    conn = get_connection(db_path)
    try:
        conn.execute("INSERT INTO pages_fts(pages_fts) VALUES('rebuild')")
        conn.commit()
    finally:
        conn.close()


def upsert_file_metadata(filepath: str, filename: str, metadata: dict, db_path: str = DB_PATH) -> None:
    """
    Insert or update contract metadata for a file.
    metadata should have: project_name, description, location, costs
    """
    import json
    conn = get_connection(db_path)
    try:
        conn.execute(
            """
            INSERT INTO file_metadata (filepath, filename, project_name, description, location, costs_json, extracted_at)
            VALUES (?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
            ON CONFLICT(filepath) DO UPDATE SET
                filename = excluded.filename,
                project_name = excluded.project_name,
                description = excluded.description,
                location = excluded.location,
                costs_json = excluded.costs_json,
                extracted_at = excluded.extracted_at
            """,
            (
                filepath,
                filename,
                metadata.get("project_name"),
                metadata.get("description"),
                metadata.get("location"),
                json.dumps(metadata.get("costs", []), ensure_ascii=False),
            )
        )
        conn.commit()
    finally:
        conn.close()


def get_file_metadata(filepath: str, db_path: str = DB_PATH) -> Optional[dict]:
    """Retrieve contract metadata for a file. Returns None if not found."""
    import json
    conn = get_connection(db_path)
    try:
        cursor = conn.execute(
            "SELECT project_name, description, location, costs_json FROM file_metadata WHERE filepath = ?",
            (filepath,)
        )
        row = cursor.fetchone()
        if row is None:
            return None
        return {
            "project_name": row["project_name"],
            "description": row["description"],
            "location": row["location"],
            "costs": json.loads(row["costs_json"]) if row["costs_json"] else [],
        }
    finally:
        conn.close()
