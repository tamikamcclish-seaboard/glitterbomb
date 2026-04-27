"""
Database Manager — SQLite CRUD operations for uploads, diagrams, and audit log.
Auto-creates schema on first run. Thread-safe for single-writer CLI use.
"""
import sqlite3
import logging
from datetime import datetime
from pathlib import Path
from typing import Optional

from .models import (
    ALL_SCHEMAS, UploadRecord, DiagramRecord, AuditRecord
)
from ..diagram.diagram_model import DiagramModel
from ..utils.exceptions import DatabaseError

logger = logging.getLogger(__name__)


class DBManager:
    """
    Manages all SQLite database operations.
    Uses context managers to ensure connections are always closed.
    Auto-creates tables on first instantiation.
    """

    def __init__(self, db_path: str | Path = "bpfg.db"):
        self.db_path = Path(db_path)
        self.db_path.parent.mkdir(parents=True, exist_ok=True)
        self._initialize_schema()
        logger.info(f"Database initialized at: {self.db_path}")

    def _get_conn(self) -> sqlite3.Connection:
        """Create a new connection with row_factory for dict-like access."""
        conn = sqlite3.connect(str(self.db_path))
        conn.row_factory = sqlite3.Row
        conn.execute("PRAGMA journal_mode=WAL")   # Better concurrent read support
        conn.execute("PRAGMA foreign_keys=ON")
        return conn

    def _initialize_schema(self) -> None:
        """Create all tables if they don't exist."""
        try:
            with self._get_conn() as conn:
                for sql in ALL_SCHEMAS:
                    conn.execute(sql)
                conn.commit()
        except sqlite3.Error as e:
            raise DatabaseError(
                operation="initialize_schema",
                db_path=str(self.db_path),
                message=f"Failed to initialize database schema: {e}"
            )

    # ── Upload operations ─────────────────────────────────────────────────────

    def save_upload(self, filename: str, content: str, content_hash: str) -> int:
        """
        Save an upload record and return its new ID.

        Args:
            filename: Original filename (or "pasted_text", "chat_input_v1", etc.)
            content: Full text content
            content_hash: MD5 hex digest of content

        Returns:
            Integer ID of the new upload record
        """
        try:
            with self._get_conn() as conn:
                cursor = conn.execute(
                    """INSERT INTO uploads (filename, content_hash, content_length, created_at)
                       VALUES (?, ?, ?, ?)""",
                    (filename, content_hash, len(content), datetime.utcnow().isoformat())
                )
                conn.commit()
                upload_id = cursor.lastrowid
                logger.debug(f"Saved upload: id={upload_id}, filename={filename}")
                return upload_id
        except sqlite3.Error as e:
            raise DatabaseError(
                operation="save_upload",
                db_path=str(self.db_path),
                message=f"Failed to save upload record: {e}"
            )

    def get_upload(self, upload_id: int) -> Optional[UploadRecord]:
        """Retrieve an upload record by ID."""
        try:
            with self._get_conn() as conn:
                row = conn.execute(
                    "SELECT * FROM uploads WHERE id = ?", (upload_id,)
                ).fetchone()
                if row:
                    return UploadRecord(
                        id=row["id"],
                        filename=row["filename"],
                        content_hash=row["content_hash"],
                        content_length=row["content_length"],
                        created_at=row["created_at"]
                    )
                return None
        except sqlite3.Error as e:
            raise DatabaseError(
                operation="get_upload",
                db_path=str(self.db_path),
                message=f"Failed to retrieve upload: {e}"
            )

    # ── Diagram operations ────────────────────────────────────────────────────

    def save_diagram(
        self,
        diagram_model: DiagramModel,
        vdx_bytes: bytes,
        upload_id: Optional[int] = None,
        output_path: Optional[str] = None
    ) -> int:
        """
        Save a generated diagram record.

        Args:
            diagram_model: The built DiagramModel
            vdx_bytes: Raw .vdx file bytes
            upload_id: Foreign key to uploads table (optional)
            output_path: Path where .vdx was saved (optional)

        Returns:
            Integer ID of the new diagram record
        """
        try:
            with self._get_conn() as conn:
                cursor = conn.execute(
                    """INSERT INTO diagrams
                       (upload_id, title, actor_count, step_count, decision_count,
                        vdx_size_bytes, output_path, created_at)
                       VALUES (?, ?, ?, ?, ?, ?, ?, ?)""",
                    (
                        upload_id,
                        diagram_model.title,
                        len(diagram_model.actors),
                        len(diagram_model.steps),
                        len(diagram_model.decisions),
                        len(vdx_bytes),
                        output_path,
                        datetime.utcnow().isoformat()
                    )
                )
                conn.commit()
                diagram_id = cursor.lastrowid
                logger.debug(f"Saved diagram: id={diagram_id}, title={diagram_model.title}")
                return diagram_id
        except sqlite3.Error as e:
            raise DatabaseError(
                operation="save_diagram",
                db_path=str(self.db_path),
                message=f"Failed to save diagram record: {e}"
            )

    def get_diagram(self, diagram_id: int) -> Optional[DiagramRecord]:
        """Retrieve a diagram record by ID."""
        try:
            with self._get_conn() as conn:
                row = conn.execute(
                    "SELECT * FROM diagrams WHERE id = ?", (diagram_id,)
                ).fetchone()
                if row:
                    return DiagramRecord(
                        id=row["id"],
                        upload_id=row["upload_id"],
                        title=row["title"],
                        actor_count=row["actor_count"],
                        step_count=row["step_count"],
                        decision_count=row["decision_count"],
                        vdx_size_bytes=row["vdx_size_bytes"],
                        output_path=row["output_path"],
                        created_at=row["created_at"]
                    )
                return None
        except sqlite3.Error as e:
            raise DatabaseError(
                operation="get_diagram",
                db_path=str(self.db_path),
                message=f"Failed to retrieve diagram: {e}"
            )

    def list_recent_diagrams(self, limit: int = 10) -> list[DiagramRecord]:
        """List most recent diagram records."""
        try:
            with self._get_conn() as conn:
                rows = conn.execute(
                    "SELECT * FROM diagrams ORDER BY id DESC LIMIT ?", (limit,)
                ).fetchall()
                return [
                    DiagramRecord(
                        id=r["id"], upload_id=r["upload_id"], title=r["title"],
                        actor_count=r["actor_count"], step_count=r["step_count"],
                        decision_count=r["decision_count"], vdx_size_bytes=r["vdx_size_bytes"],
                        output_path=r["output_path"], created_at=r["created_at"]
                    ) for r in rows
                ]
        except sqlite3.Error as e:
            raise DatabaseError(
                operation="list_recent_diagrams",
                db_path=str(self.db_path),
                message=f"Failed to list diagrams: {e}"
            )

    # ── Audit log ─────────────────────────────────────────────────────────────

    def log_audit(self, action: str, user_id: str = "cli_user", details: Optional[str] = None) -> None:
        """
        Write an immutable audit log entry.
        Audit entries are NEVER updated or deleted.

        Args:
            action: e.g. "export", "upload", "chat"
            user_id: e.g. "cli_user", "user@seaboardfoods.com"
            details: additional context (filename, output path, etc.)
        """
        try:
            with self._get_conn() as conn:
                conn.execute(
                    """INSERT INTO audit_log (action, user_id, details, timestamp)
                       VALUES (?, ?, ?, ?)""",
                    (action, user_id, details, datetime.utcnow().isoformat())
                )
                conn.commit()
                logger.debug(f"Audit logged: action={action}, user={user_id}")
        except sqlite3.Error as e:
            # Audit failures are LOGGED but NOT raised — they must never break the main flow
            logger.error(f"Failed to write audit log entry: {e}")

    def get_audit_log(self, limit: int = 50) -> list[AuditRecord]:
        """Retrieve recent audit log entries (most recent first)."""
        try:
            with self._get_conn() as conn:
                rows = conn.execute(
                    "SELECT * FROM audit_log ORDER BY id DESC LIMIT ?", (limit,)
                ).fetchall()
                return [
                    AuditRecord(
                        id=r["id"],
                        action=r["action"],
                        user_id=r["user_id"],
                        details=r["details"],
                        timestamp=r["timestamp"]
                    ) for r in rows
                ]
        except sqlite3.Error as e:
            raise DatabaseError(
                operation="get_audit_log",
                db_path=str(self.db_path),
                message=f"Failed to retrieve audit log: {e}"
            )

    def log_diagram(
        self,
        diagram_id: str,
        upload_id: str,
        diagram_name: str,
        output_path: str,
    ) -> None:
        """
        Log a generated diagram.

        Args:
            diagram_id: Unique diagram ID
            upload_id: ID of source upload
            diagram_name: User-provided name
            output_path: Path to .vdx file

        Raises:
            DatabaseError: If insert fails
        """
        # TODO: Implement diagram logging
        pass

    def log_operation(
        self,
        operation: str,
        description: str,
        status: str = "success",
        error_message: str = None,
    ) -> None:
        """
        Log an application operation.

        Args:
            operation: Operation name (parse, analyze, export, etc.)
            description: Operation description
            status: 'success' or 'error'
            error_message: Error message if status is 'error'

        Raises:
            DatabaseError: If insert fails
        """
        # TODO: Implement operation logging
        pass

    def cleanup_old_records(self, days: int = 90) -> int:
        """
        Delete records older than specified days.

        Args:
            days: Retention period in days

        Returns:
            Number of deleted records

        Raises:
            DatabaseError: If delete fails
        """
        # TODO: Implement cleanup logic
        pass
