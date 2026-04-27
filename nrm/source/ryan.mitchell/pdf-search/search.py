"""
Search orchestration module.
Handles query sanitization, search execution, and result grouping.
"""

import re
from typing import Optional
from db import search_fts, search_like


def sanitize_fts_query(query: str) -> str:
    """
    Sanitize a user query for FTS5 syntax.
    Preserves intentional FTS5 operators (AND, OR, NOT, quotes, *).
    Escapes characters that would cause syntax errors.
    """
    query = query.strip()
    if not query:
        return query

    # If the query looks like it uses FTS5 syntax intentionally, pass it through
    fts_patterns = [
        r'\bAND\b',
        r'\bOR\b',
        r'\bNOT\b',
        r'".*"',
        r'\*',
        r'\bNEAR\b',
    ]
    uses_fts_syntax = any(re.search(pattern, query) for pattern in fts_patterns)

    if uses_fts_syntax:
        return query

    # For simple queries, wrap in quotes if it contains spaces (treat as phrase)
    if " " in query:
        return f'"{query}"'

    return query


def search(
    query: str,
    mode: str = "fulltext",
    case_sensitive: bool = False,
    limit: int = 500,
    exclude: str = "",
    db_path: Optional[str] = None,
) -> dict:
    """
    Execute a search and return grouped results.

    Args:
        query: The search query string.
        mode: 'fulltext' for FTS5, 'substring' for LIKE-based search.
        case_sensitive: Only used in substring mode.
        limit: Max results to return.
        exclude: Comma-separated phrases to exclude from results.
        db_path: Optional database path override.

    Returns:
        Dict with:
        - query: Original query
        - total_matches: Total number of page matches
        - total_files: Number of unique files with matches
        - results: List of file groups, each with matches
    """
    if not query.strip():
        return {
            "query": query,
            "total_matches": 0,
            "total_files": 0,
            "results": []
        }

    # Parse exclusion terms (comma-separated, trimmed, non-empty)
    exclude_terms = [t.strip() for t in exclude.split(",") if t.strip()] if exclude.strip() else None

    db_kwargs = {"db_path": db_path} if db_path else {}

    if mode == "fulltext":
        sanitized = sanitize_fts_query(query)
        raw_results = search_fts(sanitized, limit=limit, exclude_terms=exclude_terms, **db_kwargs)
    else:
        raw_results = search_like(
            query, case_sensitive=case_sensitive, limit=limit,
            exclude_terms=exclude_terms, **db_kwargs
        )

    return group_results(query, raw_results)


def group_results(query: str, raw_results: list[dict]) -> dict:
    """
    Group raw search results by file.

    Returns:
        Structured results grouped by filename.
    """
    file_groups: dict[str, dict] = {}

    for result in raw_results:
        filepath = result["filepath"]

        if filepath not in file_groups:
            file_groups[filepath] = {
                "filename": result["filename"],
                "filepath": filepath,
                "match_count": 0,
                "matches": []
            }

        file_groups[filepath]["match_count"] += 1
        file_groups[filepath]["matches"].append({
            "page_number": result["page_number"],
            "snippet": result.get("snippet", ""),
            "extraction_method": result.get("extraction_method", ""),
            "rank": result.get("rank", 0),
        })

    # Sort files by total match count (most matches first)
    sorted_groups = sorted(
        file_groups.values(),
        key=lambda g: g["match_count"],
        reverse=True
    )

    # Sort matches within each file by page number
    for group in sorted_groups:
        group["matches"].sort(key=lambda m: m["page_number"])

    return {
        "query": query,
        "total_matches": len(raw_results),
        "total_files": len(sorted_groups),
        "results": sorted_groups
    }
