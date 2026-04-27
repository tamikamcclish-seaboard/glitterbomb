"""
End-to-end integration tests for Business Process Flow Generator.
Tests all three input pathways: upload, paste, and chat simulation.
LLM calls are mocked; all other components use real implementations.
"""
import json
import pytest
from pathlib import Path
from unittest.mock import Mock, patch, MagicMock

from src.parsers.document_parser import DocumentParser
from src.analyzer.text_analyzer import TextAnalyzer
from src.diagram.diagram_builder import DiagramBuilder
from src.export.visio_exporter import VisioExporter
from src.db.manager import DBManager
from src.utils.config import Config
from src.utils.exceptions import DocumentParseError, LLMError, DiagramGenerationError


# ── Shared test data ──────────────────────────────────────────────────────────

SAMPLE_PROCESS_TEXT = """
Project Charter: Vendor Onboarding Process

The Vendor submits an onboarding application to the Procurement Department.
The Procurement Manager reviews the application for completeness.
If the application is complete, the Legal Team conducts a contract review.
If the application is incomplete, the Vendor is notified to resubmit.
After contract review, if approved, the IT Team provisions vendor portal access.
If rejected, the Procurement Manager sends a rejection notice to the Vendor.
HR completes the final onboarding documentation.
The process ends when the Vendor receives their access credentials.
"""

MOCK_LLM_ENTITIES = {
    "actors": ["Vendor", "Procurement Manager", "Legal Team", "IT Team", "HR"],
    "trigger": "Vendor submits onboarding application",
    "steps": [
        {"step_id": "1", "actor": "Vendor", "description": "Submit onboarding application to Procurement"},
        {"step_id": "2", "actor": "Procurement Manager", "description": "Review application for completeness"},
        {"step_id": "3", "actor": "Legal Team", "description": "Conduct contract review"},
        {"step_id": "4", "actor": "IT Team", "description": "Provision vendor portal access"},
        {"step_id": "5", "actor": "HR", "description": "Complete final onboarding documentation"},
        {"step_id": "6", "actor": "Vendor", "description": "Receive access credentials"}
    ],
    "decisions": [
        {
            "step_id": "D1",
            "condition": "Is the application complete?",
            "yes_path": "Proceed to Legal review",
            "no_path": "Notify Vendor to resubmit"
        },
        {
            "step_id": "D2",
            "condition": "Is the contract approved?",
            "yes_path": "Provision IT access",
            "no_path": "Send rejection notice"
        }
    ],
    "assumptions": [
        "Standard 10-day review period assumed",
        "Vendor portal system assumed to be available"
    ]
}

MOCK_LLM_RESPONSE = json.dumps(MOCK_LLM_ENTITIES)


# ── Fixtures ──────────────────────────────────────────────────────────────────

@pytest.fixture
def mock_config(tmp_path):
    """Config mock that points DB to tmp_path."""
    config = Mock(spec=Config)
    config.llm_provider = "claude"
    config.llm_api_key = "test-key-not-real"
    config.llm_endpoint = "https://test.azure.com"
    config.llm_model = "claude-3-5-sonnet-20241022"
    config.database_path = str(tmp_path / "test.db")
    config.log_level = "DEBUG"
    return config


@pytest.fixture
def txt_file(tmp_path):
    """Sample TXT process description file."""
    f = tmp_path / "charter.txt"
    f.write_text(SAMPLE_PROCESS_TEXT, encoding="utf-8")
    return f


@pytest.fixture
def docx_file(tmp_path):
    """Sample DOCX file (real python-docx generated file)."""
    try:
        from docx import Document
        doc = Document()
        doc.add_heading("Vendor Onboarding Process Charter", 0)
        for line in SAMPLE_PROCESS_TEXT.strip().split("\n"):
            if line.strip():
                doc.add_paragraph(line.strip())
        path = tmp_path / "charter.docx"
        doc.save(str(path))
        return path
    except ImportError:
        pytest.skip("python-docx not installed")


@pytest.fixture
def db(tmp_path):
    return DBManager(db_path=tmp_path / "e2e_test.db")


# ── Integration: Parser → Analyzer → Builder → Exporter ──────────────────────

class TestE2EParseTxtToVdx:
    """Full pipeline: TXT file → parse → analyze → build → export."""

    def test_txt_upload_produces_valid_vdx(self, mock_config, txt_file, tmp_path):
        """Parse a TXT file, mock LLM, build diagram, export .vsdx."""
        import io, zipfile
        # Parse
        parser = DocumentParser(mock_config)
        text = parser.parse(txt_file)
        assert len(text) > 50

        # Analyze (mock LLM)
        analyzer = TextAnalyzer(mock_config)
        analyzer.llm_client.complete = Mock(return_value=MOCK_LLM_RESPONSE)
        entities = analyzer.analyze(text)

        assert len(entities["actors"]) == 5
        assert len(entities["steps"]) == 6
        assert len(entities["decisions"]) == 2

        # Build
        builder = DiagramBuilder(entities)
        model = builder.build()
        assert model.title
        assert len(model.actors) == 5
        assert len(model.steps) == 8  # 6 + START + END
        assert len(model.decisions) == 2

        # Export
        exporter = VisioExporter()
        vsdx_bytes = exporter.to_vdx(model)

        assert isinstance(vsdx_bytes, bytes)
        assert len(vsdx_bytes) > 500
        assert zipfile.is_zipfile(io.BytesIO(vsdx_bytes))

        # Save to file
        out = tmp_path / "output.vsdx"
        out.write_bytes(vsdx_bytes)
        assert out.exists()
        assert out.stat().st_size > 0

    def test_vdx_contains_all_actors(self, mock_config, txt_file):
        """VSDX output must reference all actor names."""
        import io, zipfile
        parser = DocumentParser(mock_config)
        text = parser.parse(txt_file)

        analyzer = TextAnalyzer(mock_config)
        analyzer.llm_client.complete = Mock(return_value=MOCK_LLM_RESPONSE)
        entities = analyzer.analyze(text)

        model = DiagramBuilder(entities).build()
        vsdx = VisioExporter().to_vdx(model)

        with zipfile.ZipFile(io.BytesIO(vsdx)) as zf:
            page_xml = zf.read("visio/pages/page1.xml").decode()
        for actor in ["Vendor", "Procurement Manager", "Legal Team", "IT Team", "HR"]:
            assert actor in page_xml, f"Actor '{actor}' not found in .vsdx output"

    def test_vdx_contains_step_descriptions(self, mock_config, txt_file):
        """VSDX must include step descriptions."""
        import io, zipfile
        parser = DocumentParser(mock_config)
        text = parser.parse(txt_file)

        analyzer = TextAnalyzer(mock_config)
        analyzer.llm_client.complete = Mock(return_value=MOCK_LLM_RESPONSE)
        entities = analyzer.analyze(text)

        model = DiagramBuilder(entities).build()
        vsdx = VisioExporter().to_vdx(model)

        with zipfile.ZipFile(io.BytesIO(vsdx)) as zf:
            page_xml = zf.read("visio/pages/page1.xml").decode()
        assert "Submit onboarding application" in page_xml
        assert "Provision vendor portal access" in page_xml

    def test_vdx_contains_decision_condition(self, mock_config, txt_file):
        """VSDX must include decision conditions."""
        import io, zipfile
        parser = DocumentParser(mock_config)
        text = parser.parse(txt_file)

        analyzer = TextAnalyzer(mock_config)
        analyzer.llm_client.complete = Mock(return_value=MOCK_LLM_RESPONSE)
        entities = analyzer.analyze(text)

        model = DiagramBuilder(entities).build()
        vsdx = VisioExporter().to_vdx(model)

        with zipfile.ZipFile(io.BytesIO(vsdx)) as zf:
            page_xml = zf.read("visio/pages/page1.xml").decode().lower()
        assert "application complete" in page_xml or "is the application" in page_xml


class TestE2EParseDocxToVdx:
    """Full pipeline: DOCX file → VSDX."""

    def test_docx_upload_produces_valid_vdx(self, mock_config, docx_file, tmp_path):
        """Parse a DOCX file and export to .vsdx."""
        import io, zipfile
        parser = DocumentParser(mock_config)
        text = parser.parse(docx_file)
        assert len(text) > 20

        analyzer = TextAnalyzer(mock_config)
        analyzer.llm_client.complete = Mock(return_value=MOCK_LLM_RESPONSE)
        entities = analyzer.analyze(text)

        model = DiagramBuilder(entities).build()
        vsdx = VisioExporter().to_vdx(model)

        assert zipfile.is_zipfile(io.BytesIO(vsdx))
        out = tmp_path / "docx_output.vsdx"
        out.write_bytes(vsdx)
        assert out.exists()


class TestE2EPasteToVdx:
    """Full pipeline: pasted text → VSDX."""

    def test_paste_text_produces_valid_vdx(self, mock_config, tmp_path):
        """Directly analyze pasted text and produce .vsdx."""
        import io, zipfile
        text = SAMPLE_PROCESS_TEXT

        analyzer = TextAnalyzer(mock_config)
        analyzer.llm_client.complete = Mock(return_value=MOCK_LLM_RESPONSE)
        entities = analyzer.analyze(text)

        model = DiagramBuilder(entities).build()
        vsdx = VisioExporter().to_vdx(model)

        assert len(vsdx) > 0
        assert zipfile.is_zipfile(io.BytesIO(vsdx))

    def test_paste_exceeding_5000_chars_handled(self, mock_config):
        """TextAnalyzer should handle long inputs gracefully (truncates to 8000 in LLM prompt)."""
        long_text = "A " * 3000  # 6000 chars

        analyzer = TextAnalyzer(mock_config)
        analyzer.llm_client.complete = Mock(return_value=MOCK_LLM_RESPONSE)

        # Should not raise — LLM prompt truncates to 8000 chars
        entities = analyzer.analyze(long_text)
        assert "actors" in entities


class TestE2EChatSimulation:
    """Simulate chat flow: text description → VSDX."""

    def test_chat_description_produces_valid_diagram(self, mock_config):
        """Simulate chat input processing."""
        import io, zipfile
        chat_text = (
            "A customer places an order. The Sales team confirms the order. "
            "The Warehouse team picks and packs the items. "
            "If all items are in stock, Shipping dispatches. "
            "If out of stock, the customer is notified and order is cancelled."
        )

        analyzer = TextAnalyzer(mock_config)
        analyzer.llm_client.complete = Mock(return_value=json.dumps({
            "actors": ["Customer", "Sales", "Warehouse", "Shipping"],
            "trigger": "Customer places an order",
            "steps": [
                {"step_id": "1", "actor": "Customer", "description": "Place order"},
                {"step_id": "2", "actor": "Sales", "description": "Confirm order"},
                {"step_id": "3", "actor": "Warehouse", "description": "Pick and pack items"},
                {"step_id": "4", "actor": "Shipping", "description": "Dispatch order"}
            ],
            "decisions": [
                {
                    "step_id": "D1",
                    "condition": "Are all items in stock?",
                    "yes_path": "Ship the order",
                    "no_path": "Notify customer, cancel order"
                }
            ],
            "assumptions": ["Standard SLA applies"]
        }))

        entities = analyzer.analyze(chat_text)
        model = DiagramBuilder(entities).build()
        vsdx = VisioExporter().to_vdx(model)

        assert zipfile.is_zipfile(io.BytesIO(vsdx))
        with zipfile.ZipFile(io.BytesIO(vsdx)) as zf:
            page_xml = zf.read("visio/pages/page1.xml").decode()
        assert "Customer" in page_xml
        assert "Sales" in page_xml


# ── Integration: Pipeline + Database ─────────────────────────────────────────

class TestE2EWithDatabase:
    """End-to-end pipeline including database persistence."""

    def test_full_pipeline_saves_to_db(self, mock_config, txt_file, tmp_path, db):
        """Complete pipeline saves upload and diagram to SQLite."""
        # Parse
        parser = DocumentParser(mock_config)
        text = parser.parse(txt_file)

        # Analyze (mock LLM)
        analyzer = TextAnalyzer(mock_config)
        analyzer.llm_client.complete = Mock(return_value=MOCK_LLM_RESPONSE)
        entities = analyzer.analyze(text)

        # Build
        model = DiagramBuilder(entities).build()

        # Export
        vdx = VisioExporter().to_vdx(model)

        # Save to DB
        import hashlib
        content_hash = hashlib.md5(text.encode()).hexdigest()
        uid = db.save_upload(txt_file.name, text, content_hash)
        did = db.save_diagram(model, vdx, upload_id=uid, output_path=str(tmp_path / "out.vsdx"))
        db.log_audit("export", "test_user", f"file={txt_file.name}")

        # Verify DB state
        upload = db.get_upload(uid)
        diagram = db.get_diagram(did)
        audit = db.get_audit_log()

        assert upload.filename == "charter.txt"
        assert diagram.title == model.title
        assert diagram.actor_count == 5
        assert diagram.step_count == 8
        assert len(audit) == 1
        assert audit[0].action == "export"

    def test_multiple_diagrams_stored(self, mock_config, tmp_path, db):
        """Multiple diagram generation runs all persist correctly."""
        texts = [
            "HR reviews application. IT provisions access.",
            "Finance approves budget. PM schedules project."
        ]

        for i, text in enumerate(texts):
            analyzer = TextAnalyzer(mock_config)
            analyzer.llm_client.complete = Mock(return_value=json.dumps({
                "actors": [f"Actor{i}A", f"Actor{i}B"],
                "trigger": f"Process {i} started",
                "steps": [
                    {"step_id": "1", "actor": f"Actor{i}A", "description": f"Step one of process {i}"},
                    {"step_id": "2", "actor": f"Actor{i}B", "description": f"Step two of process {i}"}
                ],
                "decisions": [],
                "assumptions": []
            }))
            entities = analyzer.analyze(text)
            model = DiagramBuilder(entities).build()
            vdx = VisioExporter().to_vdx(model)
            db.save_diagram(model, vdx)

        recent = db.list_recent_diagrams()
        assert len(recent) == 2


# ── Error scenario tests ──────────────────────────────────────────────────────

class TestE2EErrorScenarios:
    """Test graceful handling of error conditions."""

    def test_invalid_file_raises_document_parse_error(self, mock_config, tmp_path):
        """Non-existent file raises DocumentParseError."""
        parser = DocumentParser(mock_config)
        with pytest.raises(DocumentParseError):
            parser.parse(tmp_path / "nonexistent.docx")

    def test_unsupported_format_raises(self, mock_config, tmp_path):
        """Unsupported file format raises DocumentParseError."""
        bad_file = tmp_path / "test.xyz"
        bad_file.write_text("content")
        parser = DocumentParser(mock_config)
        with pytest.raises(DocumentParseError, match="Unsupported"):
            parser.parse(bad_file)

    def test_llm_failure_falls_back_gracefully(self, mock_config, txt_file):
        """LLM failure triggers rule-based fallback — still produces a diagram."""
        parser = DocumentParser(mock_config)
        text = parser.parse(txt_file)

        analyzer = TextAnalyzer(mock_config)
        analyzer.llm_client.complete = Mock(side_effect=LLMError(
            provider="claude", message="Rate limit exceeded"
        ))
        entities = analyzer.analyze(text)

        # Should still produce entities via fallback
        assert "actors" in entities
        assert "steps" in entities
        assert len(entities["steps"]) >= 1
        assert any("LLM extraction was unavailable" in a for a in entities["assumptions"])

        # Should still produce a valid diagram
        import io, zipfile
        model = DiagramBuilder(entities).build()
        vdx = VisioExporter().to_vdx(model)
        assert zipfile.is_zipfile(io.BytesIO(vdx))

    def test_empty_text_raises_diagram_generation_error(self, mock_config):
        """Empty text raises DiagramGenerationError before LLM is called."""
        analyzer = TextAnalyzer(mock_config)
        with pytest.raises(DiagramGenerationError, match="empty"):
            analyzer.analyze("")

    def test_malformed_llm_json_falls_back(self, mock_config):
        """Malformed LLM JSON falls back to rule-based extraction."""
        analyzer = TextAnalyzer(mock_config)
        analyzer.llm_client.complete = Mock(return_value="{not valid json }")
        entities = analyzer.analyze(SAMPLE_PROCESS_TEXT)
        assert "actors" in entities  # fallback succeeded


# ── Performance smoke test ────────────────────────────────────────────────────

class TestE2EPerformance:
    """Smoke tests to detect obvious performance regressions."""

    def test_full_pipeline_completes_under_10s(self, mock_config, txt_file, tmp_path):
        """Full parse→analyze→build→export should complete in < 10s (mocked LLM)."""
        import time

        parser = DocumentParser(mock_config)
        analyzer = TextAnalyzer(mock_config)
        analyzer.llm_client.complete = Mock(return_value=MOCK_LLM_RESPONSE)

        start = time.time()

        text = parser.parse(txt_file)
        entities = analyzer.analyze(text)
        model = DiagramBuilder(entities).build()
        vdx = VisioExporter().to_vdx(model)

        elapsed = time.time() - start

        assert elapsed < 10.0, f"Pipeline took {elapsed:.2f}s (> 10s threshold)"
        assert len(vdx) > 0
