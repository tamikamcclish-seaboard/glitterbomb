"""Tests for VisioExporter .vsdx (Open XML) generation."""
import io
import zipfile

import pytest
from lxml import etree

from src.export.visio_exporter import VisioExporter
from src.diagram.diagram_builder import DiagramBuilder
from src.diagram.diagram_model import DiagramModel, Actor, Step, Decision, Edge
from src.utils.exceptions import VisioExportError

_NS = "http://schemas.microsoft.com/office/visio/2012/main"

FULL_ENTITIES = {
    "actors": ["HR Manager", "Vendor", "IT Team"],
    "trigger": "Vendor submits onboarding request",
    "steps": [
        {"step_id": "1", "actor": "Vendor", "description": "Submit onboarding request"},
        {"step_id": "2", "actor": "HR Manager", "description": "Review application"},
        {"step_id": "3", "actor": "IT Team", "description": "Provision system access"},
    ],
    "decisions": [
        {
            "step_id": "D1",
            "condition": "Is background check approved?",
            "yes_path": "Proceed to access provisioning",
            "no_path": "Reject and notify vendor",
        }
    ],
    "assumptions": [],
}


def _read_part(vsdx_bytes, part_name):
    """Extract and parse an XML part from a VSDX ZIP."""
    with zipfile.ZipFile(io.BytesIO(vsdx_bytes)) as zf:
        return etree.fromstring(zf.read(part_name))


@pytest.fixture
def exporter():
    return VisioExporter()


@pytest.fixture
def full_model():
    return DiagramBuilder(FULL_ENTITIES).build()


class TestVisioExporter:

    def test_to_vdx_returns_bytes(self, exporter, full_model):
        result = exporter.to_vdx(full_model)
        assert isinstance(result, bytes)
        assert len(result) > 0

    def test_output_is_valid_zip(self, exporter, full_model):
        result = exporter.to_vdx(full_model)
        assert zipfile.is_zipfile(io.BytesIO(result))

    def test_root_element_is_visio_document(self, exporter, full_model):
        result = exporter.to_vdx(full_model)
        doc = _read_part(result, "visio/document.xml")
        assert "VisioDocument" in doc.tag

    def test_contains_pages_element(self, exporter, full_model):
        result = exporter.to_vdx(full_model)
        pages = _read_part(result, "visio/pages/pages.xml")
        assert "Pages" in pages.tag

    def test_contains_shapes(self, exporter, full_model):
        result = exporter.to_vdx(full_model)
        page = _read_part(result, "visio/pages/page1.xml")
        shapes = page.findall(f".//{{{_NS}}}Shape")
        assert len(shapes) > 0

    def test_document_xml_is_valid(self, exporter, full_model):
        result = exporter.to_vdx(full_model)
        doc = _read_part(result, "visio/document.xml")
        assert "VisioDocument" in doc.tag

    def test_empty_model_still_produces_valid_xml(self, exporter):
        """A model with no actors/steps still produces a valid VSDX."""
        model = DiagramModel(title="Test", trigger="T")
        result = exporter.to_vdx(model)
        assert zipfile.is_zipfile(io.BytesIO(result))
        doc = _read_part(result, "visio/document.xml")
        assert doc is not None

    def test_xml_declaration_present(self, exporter, full_model):
        result = exporter.to_vdx(full_model)
        with zipfile.ZipFile(io.BytesIO(result)) as zf:
            doc_xml = zf.read("visio/document.xml")
        assert doc_xml.startswith(b"<?xml")

    def test_output_contains_actor_name(self, exporter, full_model):
        result = exporter.to_vdx(full_model)
        page = _read_part(result, "visio/pages/page1.xml")
        texts = ["".join(el.itertext()) for el in page.findall(f".//{{{_NS}}}Text")]
        all_text = " ".join(texts)
        assert "HR Manager" in all_text or "Vendor" in all_text

    def test_output_contains_step_description(self, exporter, full_model):
        result = exporter.to_vdx(full_model)
        page = _read_part(result, "visio/pages/page1.xml")
        texts = ["".join(el.itertext()) for el in page.findall(f".//{{{_NS}}}Text")]
        all_text = " ".join(texts)
        assert "Submit onboarding request" in all_text or "Review application" in all_text

    def test_output_contains_decision_condition(self, exporter, full_model):
        result = exporter.to_vdx(full_model)
        page = _read_part(result, "visio/pages/page1.xml")
        texts = ["".join(el.itertext()) for el in page.findall(f".//{{{_NS}}}Text")]
        all_text = " ".join(texts).lower()
        assert "background check" in all_text or "approved" in all_text

    def test_minimal_model_exports(self, exporter):
        entities = {
            "actors": ["Process Owner"],
            "trigger": "Start",
            "steps": [
                {"step_id": "1", "actor": "Process Owner", "description": "Do something"}
            ],
            "decisions": [],
            "assumptions": [],
        }
        model = DiagramBuilder(entities).build()
        result = exporter.to_vdx(model)
        assert isinstance(result, bytes)
        assert zipfile.is_zipfile(io.BytesIO(result))

    def test_multiple_actors_generate_swimlane_headers(self, exporter, full_model):
        result = exporter.to_vdx(full_model)
        page = _read_part(result, "visio/pages/page1.xml")
        texts = ["".join(el.itertext()) for el in page.findall(f".//{{{_NS}}}Text")]
        all_text = " ".join(texts)
        assert "HR Manager" in all_text
        assert "Vendor" in all_text
        assert "IT Team" in all_text

    def test_document_has_stylesheets(self, exporter, full_model):
        result = exporter.to_vdx(full_model)
        doc = _read_part(result, "visio/document.xml")
        styles = doc.findall(f".//{{{_NS}}}StyleSheet")
        assert len(styles) >= 1

    def test_connects_element_present_when_edges_exist(self, exporter, full_model):
        result = exporter.to_vdx(full_model)
        page = _read_part(result, "visio/pages/page1.xml")
        connects = page.findall(f".//{{{_NS}}}Connects")
        assert len(connects) >= 1

    def test_output_size_reasonable(self, exporter, full_model):
        """Output should be at least a few KB."""
        result = exporter.to_vdx(full_model)
        assert len(result) > 1000

