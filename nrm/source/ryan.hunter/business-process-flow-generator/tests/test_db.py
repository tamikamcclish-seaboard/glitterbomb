"""Tests for DBManager — SQLite CRUD operations."""
import pytest
from pathlib import Path
from unittest.mock import MagicMock

from src.db.manager import DBManager
from src.db.models import UploadRecord, DiagramRecord, AuditRecord
from src.diagram.diagram_model import DiagramModel, Actor, Step, Decision
from src.utils.exceptions import DatabaseError


@pytest.fixture
def db(tmp_path):
    """Create a temporary in-memory-style DB for each test."""
    return DBManager(db_path=tmp_path / "test.db")


@pytest.fixture
def sample_model():
    """Minimal DiagramModel for testing."""
    model = DiagramModel(title="Test Process", trigger="Start")
    model.actors = [Actor("HR", 0), Actor("IT", 1)]
    model.steps = [Step("1", "HR", "Review"), Step("2", "IT", "Provision")]
    model.decisions = []
    model.edges = []
    model.assumptions = []
    return model


class TestDBManager:

    def test_schema_created_on_init(self, tmp_path):
        db_path = tmp_path / "new.db"
        db = DBManager(db_path)
        # If schema creation failed, subsequent ops would fail
        assert db_path.exists()

    def test_save_and_get_upload(self, db):
        uid = db.save_upload("test.docx", "content here", "abc123hash")
        assert uid > 0
        record = db.get_upload(uid)
        assert record is not None
        assert record.filename == "test.docx"
        assert record.content_hash == "abc123hash"
        assert record.content_length == len("content here")

    def test_get_upload_not_found_returns_none(self, db):
        result = db.get_upload(99999)
        assert result is None

    def test_save_and_get_diagram(self, db, sample_model):
        uid = db.save_upload("test.txt", "some text", "hash1")
        vdx = b"<fake vdx bytes>"
        did = db.save_diagram(sample_model, vdx, upload_id=uid, output_path="/out/test.vdx")
        assert did > 0

        record = db.get_diagram(did)
        assert record is not None
        assert record.title == "Test Process"
        assert record.actor_count == 2
        assert record.step_count == 2
        assert record.decision_count == 0
        assert record.vdx_size_bytes == len(vdx)
        assert record.output_path == "/out/test.vdx"
        assert record.upload_id == uid

    def test_save_diagram_without_upload_id(self, db, sample_model):
        """Diagrams can be saved without a linked upload (e.g., paste mode)."""
        vdx = b"<vdx/>"
        did = db.save_diagram(sample_model, vdx)
        record = db.get_diagram(did)
        assert record.upload_id is None

    def test_get_diagram_not_found(self, db):
        result = db.get_diagram(99999)
        assert result is None

    def test_list_recent_diagrams(self, db, sample_model):
        vdx = b"<vdx/>"
        for i in range(3):
            db.save_diagram(sample_model, vdx, output_path=f"/out/test{i}.vdx")
        results = db.list_recent_diagrams(limit=2)
        assert len(results) == 2

    def test_list_recent_diagrams_empty(self, db):
        results = db.list_recent_diagrams()
        assert results == []

    def test_audit_log_write(self, db):
        db.log_audit("export", "test_user", "file=test.docx")
        db.log_audit("upload", "test_user", "file=notes.txt")
        log = db.get_audit_log()
        assert len(log) == 2
        actions = {r.action for r in log}
        assert "export" in actions
        assert "upload" in actions

    def test_audit_log_never_raises(self, db, monkeypatch):
        """Audit failures must NEVER propagate to caller."""
        import sqlite3

        class BrokenConn:
            def execute(self, *a, **kw): raise sqlite3.Error("disk full")
            def commit(self): pass
            def __enter__(self): return self
            def __exit__(self, *a): pass

        monkeypatch.setattr(db, "_get_conn", lambda: BrokenConn())
        # Should NOT raise — audit failures are silently logged
        db.log_audit("export", "test_user", "details")  # No exception

    def test_get_audit_log_returns_most_recent_first(self, db):
        db.log_audit("first", "user1")
        db.log_audit("second", "user2")
        log = db.get_audit_log()
        # Most recent first
        assert log[0].action == "second"
        assert log[1].action == "first"

    def test_multiple_schemas_idempotent(self, tmp_path):
        """Creating schema twice should not fail (IF NOT EXISTS)."""
        db_path = tmp_path / "idempotent.db"
        db1 = DBManager(db_path)
        db2 = DBManager(db_path)  # Should not raise
        assert db2 is not None
