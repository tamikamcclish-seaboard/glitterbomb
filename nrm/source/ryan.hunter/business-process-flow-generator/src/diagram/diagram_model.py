"""
Diagram Model — in-memory representation of a business process flow.
These dataclasses are the contract between TextAnalyzer output and VisioExporter.
"""
from dataclasses import dataclass, field
from typing import Optional


@dataclass
class Actor:
    """A role or person who performs actions in the process."""
    name: str
    swimlane_index: int = 0  # 0-based column index in Visio swimlane layout

    def __hash__(self):
        return hash(self.name)

    def __eq__(self, other):
        return isinstance(other, Actor) and self.name == other.name


@dataclass
class Step:
    """A single process action performed by one actor."""
    step_id: str
    actor_name: str
    description: str
    order: int = 0                   # Global draw order
    x: float = 0.0                   # Visio coordinate (inches from page left)
    y: float = 0.0                   # Visio coordinate (inches from page top)
    width: float = 2.0
    height: float = 0.75
    shape_type: str = "process"      # "process" | "start" | "end"
    routes_to: str = ""               # Target description for loop-back routing


@dataclass
class Decision:
    """A conditional branch point (diamond shape in flow diagrams)."""
    step_id: str
    condition: str
    yes_path: str
    no_path: str
    after_step: str = ""
    x: float = 0.0
    y: float = 0.0
    width: float = 1.5
    height: float = 1.5
    shape_type: str = "decision"


@dataclass
class Edge:
    """A directed connection between two elements."""
    from_id: str         # step_id or decision step_id of source
    to_id: str           # step_id or decision step_id of target
    label: str = ""      # "Yes", "No", or empty for sequential


@dataclass
class DiagramModel:
    """
    Complete in-memory representation of a business process flow.
    Produced by DiagramBuilder; consumed by VisioExporter.
    """
    title: str
    trigger: str
    actors: list[Actor] = field(default_factory=list)
    steps: list[Step] = field(default_factory=list)
    decisions: list[Decision] = field(default_factory=list)
    edges: list[Edge] = field(default_factory=list)
    assumptions: list[str] = field(default_factory=list)

    def get_actor(self, name: str) -> Optional[Actor]:
        for a in self.actors:
            if a.name == name:
                return a
        return None

    def get_step(self, step_id: str) -> Optional[Step]:
        for s in self.steps:
            if s.step_id == step_id:
                return s
        return None

    def get_decision(self, step_id: str) -> Optional[Decision]:
        for d in self.decisions:
            if d.step_id == step_id:
                return d
        return None

    def all_element_ids(self) -> set[str]:
        ids = {s.step_id for s in self.steps}
        ids |= {d.step_id for d in self.decisions}
        return ids

    def validate(self) -> list[str]:
        """
        Validate the diagram model for structural integrity.
        Returns list of warning strings (empty = valid).
        """
        warnings = []
        all_ids = self.all_element_ids()

        # Check edges reference valid IDs
        for edge in self.edges:
            if edge.from_id not in all_ids:
                warnings.append(f"Edge references unknown source: {edge.from_id}")
            if edge.to_id not in all_ids:
                warnings.append(f"Edge references unknown target: {edge.to_id}")

        # Check all steps have a known actor
        actor_names = {a.name for a in self.actors}
        for step in self.steps:
            if step.actor_name not in actor_names:
                warnings.append(f"Step '{step.step_id}' references unknown actor: {step.actor_name}")

        # Check decisions have Yes AND No branches
        for decision in self.decisions:
            edges_from = [e for e in self.edges if e.from_id == decision.step_id]
            labels = {e.label for e in edges_from}
            if "Yes" not in labels:
                warnings.append(f"Decision '{decision.step_id}' missing Yes edge")
            if "No" not in labels:
                warnings.append(f"Decision '{decision.step_id}' missing No edge")

        return warnings
