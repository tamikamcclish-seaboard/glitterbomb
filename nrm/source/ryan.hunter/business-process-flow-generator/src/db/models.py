"""
Database Models — SQLite schema for uploads, diagrams, and audit trail.
Uses Python stdlib sqlite3 directly (no ORM). Schema is auto-created on first run.
"""
from dataclasses import dataclass
from datetime import datetime
from typing import Optional


CREATE_UPLOADS_TABLE = """
CREATE TABLE IF NOT EXISTS uploads (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    filename TEXT NOT NULL,
    content_hash TEXT NOT NULL,
    content_length INTEGER NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
"""

CREATE_DIAGRAMS_TABLE = """
CREATE TABLE IF NOT EXISTS diagrams (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    upload_id INTEGER REFERENCES uploads(id),
    title TEXT NOT NULL,
    actor_count INTEGER NOT NULL DEFAULT 0,
    step_count INTEGER NOT NULL DEFAULT 0,
    decision_count INTEGER NOT NULL DEFAULT 0,
    vdx_size_bytes INTEGER NOT NULL DEFAULT 0,
    output_path TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
"""

CREATE_AUDIT_LOG_TABLE = """
CREATE TABLE IF NOT EXISTS audit_log (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    action TEXT NOT NULL,
    user_id TEXT NOT NULL DEFAULT 'cli_user',
    details TEXT,
    timestamp TEXT NOT NULL DEFAULT (datetime('now'))
);
"""

ALL_SCHEMAS = [CREATE_UPLOADS_TABLE, CREATE_DIAGRAMS_TABLE, CREATE_AUDIT_LOG_TABLE]


@dataclass
class UploadRecord:
    id: Optional[int]
    filename: str
    content_hash: str
    content_length: int
    created_at: str


@dataclass
class DiagramRecord:
    id: Optional[int]
    upload_id: Optional[int]
    title: str
    actor_count: int
    step_count: int
    decision_count: int
    vdx_size_bytes: int
    output_path: Optional[str]
    created_at: str


@dataclass
class AuditRecord:
    id: Optional[int]
    action: str
    user_id: str
    details: Optional[str]
    timestamp: str
