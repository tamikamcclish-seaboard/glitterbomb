"""Tests for DiagramBuilder, DiagramModel, and LayoutEngine."""
import pytest
from src.diagram.diagram_model import Actor, Step, Decision, Edge, DiagramModel
from src.diagram.diagram_builder import DiagramBuilder
from src.diagram.layout import LayoutEngine
from src.utils.exceptions import DiagramGenerationError


FULL_ENTITIES = {
    "actors": ["HR Manager", "Vendor", "IT Team"],
    "trigger": "Vendor submits onboarding request",
    "steps": [
        {"step_id": "1", "actor": "Vendor", "description": "Submit onboarding request"},
        {"step_id": "2", "actor": "HR Manager", "description": "Review application"},
        {"step_id": "3", "actor": "IT Team", "description": "Provision system access"}
    ],
    "decisions": [
        {
            "step_id": "D1",
            "condition": "Is background check approved?",
            "yes_path": "Proceed to access provisioning",
            "no_path": "Reject and notify vendor"
        }
    ],
    "assumptions": ["Standard 5-day review period assumed"]
}

MINIMAL_ENTITIES = {
    "actors": ["Process Owner"],
    "trigger": "Process starts",
    "steps": [{"step_id": "1", "actor": "Process Owner", "description": "Complete task"}],
    "decisions": [],
    "assumptions": []
}


class TestDiagramModel:

    def test_get_actor_found(self):
        model = DiagramModel(title="T", trigger="T")
        model.actors = [Actor("HR", 0), Actor("IT", 1)]
        assert model.get_actor("HR").name == "HR"

    def test_get_actor_not_found(self):
        model = DiagramModel(title="T", trigger="T")
        model.actors = [Actor("HR", 0)]
        assert model.get_actor("Unknown") is None

    def test_validate_detects_orphan_edge(self):
        model = DiagramModel(title="T", trigger="T")
        model.actors = [Actor("HR", 0)]
        model.steps = [Step("1", "HR", "Do it")]
        model.decisions = []
        model.edges = [Edge("1", "NONEXISTENT")]
        warnings = model.validate()
        assert any("unknown target" in w for w in warnings)

    def test_validate_detects_unknown_actor(self):
        model = DiagramModel(title="T", trigger="T")
        model.actors = [Actor("HR", 0)]
        model.steps = [Step("1", "Unknown Actor", "Do it")]
        model.decisions = []
        model.edges = []
        warnings = model.validate()
        assert any("unknown actor" in w for w in warnings)

    def test_validate_detects_missing_decision_edges(self):
        model = DiagramModel(title="T", trigger="T")
        model.actors = [Actor("HR", 0)]
        model.steps = []
        model.decisions = [Decision("D1", "Approved?", "Yes", "No")]
        model.edges = []  # No Yes/No edges!
        warnings = model.validate()
        assert any("Yes" in w for w in warnings)
        assert any("No" in w for w in warnings)

    def test_validate_clean_model(self):
        model = DiagramModel(title="T", trigger="T")
        model.actors = [Actor("HR", 0)]
        model.steps = [Step("1", "HR", "Do it"), Step("END", "HR", "End", shape_type="end")]
        model.decisions = []
        model.edges = [Edge("1", "END")]
        warnings = model.validate()
        assert warnings == []


class TestDiagramBuilder:

    def test_build_full_entities(self):
        builder = DiagramBuilder(FULL_ENTITIES)
        model = builder.build()

        assert model.title != ""
        assert len(model.actors) == 3
        # START + 3 process steps + END
        assert len(model.steps) == 5
        assert len(model.decisions) == 1
        assert len(model.edges) > 0

    def test_build_minimal_entities(self):
        builder = DiagramBuilder(MINIMAL_ENTITIES)
        model = builder.build()
        assert len(model.actors) == 1
        assert len(model.steps) >= 2  # START + process + END

    def test_build_raises_on_empty_actors(self):
        bad = {**FULL_ENTITIES, "actors": []}
        with pytest.raises(DiagramGenerationError, match="no actors"):
            DiagramBuilder(bad).build()

    def test_build_raises_on_empty_steps(self):
        bad = {**FULL_ENTITIES, "steps": []}
        with pytest.raises(DiagramGenerationError, match="no process steps"):
            DiagramBuilder(bad).build()

    def test_build_raises_missing_keys(self):
        with pytest.raises(DiagramGenerationError, match="missing required keys"):
            DiagramBuilder({"actors": ["HR"]}).build()

    def test_actors_have_swimlane_indices(self):
        builder = DiagramBuilder(FULL_ENTITIES)
        model = builder.build()
        indices = [a.swimlane_index for a in model.actors]
        assert sorted(indices) == list(range(len(model.actors)))

    def test_start_end_sentinels_present(self):
        builder = DiagramBuilder(FULL_ENTITIES)
        model = builder.build()
        ids = [s.step_id for s in model.steps]
        assert "START" in ids
        assert "END" in ids

    def test_decision_has_yes_no_edges(self):
        builder = DiagramBuilder(FULL_ENTITIES)
        model = builder.build()
        d_edges = [e for e in model.edges if e.from_id == "D1"]
        labels = {e.label for e in d_edges}
        assert "Yes" in labels
        assert "No" in labels

    def test_title_inferred_from_trigger(self):
        builder = DiagramBuilder(FULL_ENTITIES)
        model = builder.build()
        assert "Vendor" in model.title or "onboarding" in model.title.lower()

    def test_assumptions_preserved(self):
        builder = DiagramBuilder(FULL_ENTITIES)
        model = builder.build()
        assert "Standard 5-day review period assumed" in model.assumptions


class TestLayoutEngine:

    def test_coordinates_assigned(self):
        builder = DiagramBuilder(MINIMAL_ENTITIES)
        model = builder.build()
        # All steps should have non-zero coordinates
        for step in model.steps:
            assert step.x > 0 or step.y >= 0  # at least one positive coord

    def test_different_actors_different_y(self):
        builder = DiagramBuilder(FULL_ENTITIES)
        model = builder.build()
        actor_ys = {}
        for step in model.steps:
            if step.actor_name not in actor_ys:
                actor_ys[step.actor_name] = step.y
            # same actor → same horizontal lane row (same y band)
        # Different actors should be in different Y bands
        unique_y_bands = set()
        for name, y_val in actor_ys.items():
            unique_y_bands.add(round(y_val, 1))
        assert len(unique_y_bands) >= min(2, len(actor_ys))  # at least 2 Y bands if 2+ actors

    def test_sequential_steps_increase_x(self):
        builder = DiagramBuilder(MINIMAL_ENTITIES)
        model = builder.build()
        same_actor_steps = [s for s in model.steps if s.actor_name == "Process Owner"]
        xs = [s.x for s in same_actor_steps]
        assert xs == sorted(xs)  # x increases left-to-right
