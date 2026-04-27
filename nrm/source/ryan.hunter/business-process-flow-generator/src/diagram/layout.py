"""
Layout Engine — assigns x/y coordinates to DiagramModel elements for Visio export.
Horizontal swimlane rows with left-to-right BPMN flow.
"""
import logging
from .diagram_model import DiagramModel, Step, Decision

logger = logging.getLogger(__name__)

# Horizontal swimlane layout constants (inches)
LANE_LABEL_WIDTH = 1.5     # Width of actor label on left
LANE_HEIGHT = 2.0          # Height of each horizontal swimlane
LANE_TOP_MARGIN = 0.5      # Gap from page top to first lane
HORIZONTAL_GAP = 1.0       # Gap between shapes left-to-right
LEFT_START = 2.5           # X offset where shapes start (after label)
TASK_WIDTH = 2.0
TASK_HEIGHT = 0.8
EVENT_DIAMETER = 0.6
GATEWAY_SIZE = 0.8


class LayoutEngine:
    """
    Assigns Visio page coordinates (x, y in inches) to each step and decision.
    Layout: horizontal swimlane rows (one per actor), elements flow left-to-right.
    """

    def apply(self, model: DiagramModel) -> None:
        """Mutate model in-place: set x, y on every Step and Decision."""
        if not model.actors:
            return

        # Map actor name → swimlane row index (0-based)
        actor_row: dict[str, int] = {}
        for actor in model.actors:
            actor_row[actor.name] = actor.swimlane_index

        # Use a single global X cursor so the flow progresses strictly
        # left-to-right across ALL lanes (BPMN style).
        global_x = LEFT_START

        # Build edge map so we can look up each decision's predecessor
        predecessor: dict[str, str] = {}  # element_id → preceding element_id
        for edge in model.edges:
            if not edge.label:  # sequential (unlabelled) edges only
                predecessor[edge.to_id] = edge.from_id

        # Map step_id → actor_name for quick lookup
        step_actor: dict[str, str] = {s.step_id: s.actor_name for s in model.steps}

        # Collect decision positions so we can place synthetic No-path steps
        decision_positions: dict[str, tuple[float, float]] = {}  # step_id → (x, y)

        all_elements = self._merge_order(model)
        for element in all_elements:
            if isinstance(element, Step):
                # Skip synthetic No-path steps — they are positioned later
                if hasattr(element, '_no_path_parent'):
                    continue

                actor = element.actor_name
                if actor not in actor_row:
                    actor = model.actors[0].name

                row_idx = actor_row[actor]
                lane_center_y = LANE_TOP_MARGIN + row_idx * LANE_HEIGHT + LANE_HEIGHT / 2

                element.x = global_x

                if element.shape_type in ("start", "end"):
                    element.width = EVENT_DIAMETER
                    element.height = EVENT_DIAMETER
                    element.y = lane_center_y - EVENT_DIAMETER / 2
                    global_x += EVENT_DIAMETER + HORIZONTAL_GAP
                else:
                    element.width = TASK_WIDTH
                    element.height = TASK_HEIGHT
                    element.y = lane_center_y - TASK_HEIGHT / 2
                    global_x += TASK_WIDTH + HORIZONTAL_GAP

            elif isinstance(element, Decision):
                # Place decision in the predecessor's lane (the step that
                # feeds into this decision via a sequential edge).
                pred_id = predecessor.get(element.step_id)
                pred_actor = step_actor.get(pred_id, "") if pred_id else ""
                actor = pred_actor if pred_actor in actor_row else model.actors[0].name

                row_idx = actor_row[actor]
                lane_center_y = LANE_TOP_MARGIN + row_idx * LANE_HEIGHT + LANE_HEIGHT / 2

                element.x = global_x
                element.y = lane_center_y - GATEWAY_SIZE / 2
                element.width = GATEWAY_SIZE
                element.height = GATEWAY_SIZE
                decision_positions[element.step_id] = (global_x, element.y)
                global_x += GATEWAY_SIZE + HORIZONTAL_GAP

        # Position synthetic No-path steps in their actor's swimlane,
        # placed to the right of their parent decision so they don't overlap.
        for step in model.steps:
            if not hasattr(step, '_no_path_parent'):
                continue
            parent_pos = decision_positions.get(step._no_path_parent)
            if parent_pos:
                px, _ = parent_pos
                # Place after the decision diamond with a gap
                step.x = px + GATEWAY_SIZE + HORIZONTAL_GAP
            else:
                step.x = global_x

            # Place in the correct actor swimlane
            actor = step.actor_name
            if actor not in actor_row:
                actor = model.actors[0].name
            row_idx = actor_row[actor]
            lane_center_y = LANE_TOP_MARGIN + row_idx * LANE_HEIGHT + LANE_HEIGHT / 2

            step.width = TASK_WIDTH
            step.height = TASK_HEIGHT
            step.y = lane_center_y - TASK_HEIGHT / 2

            # Advance global_x if this synthetic step extends past it,
            # so subsequent elements don't overlap
            step_right_edge = step.x + TASK_WIDTH + HORIZONTAL_GAP
            if step_right_edge > global_x:
                global_x = step_right_edge

        logger.debug(f"Layout applied: {len(all_elements)} elements positioned")

    def _merge_order(self, model: DiagramModel) -> list:
        """
        Interleave steps and decisions in draw order.

        Uses the same 3-tier positioning as DiagramBuilder._ordered_flow:
        1. Primary: use after_step to insert decision right after that step
        2. Secondary: insert before yes-target step (matched by description)
        3. Fallback: numeric-suffix ordering
        """
        elements = list(model.steps)

        for decision in model.decisions:
            inserted = False

            # Primary: use after_step to position the decision
            if decision.after_step:
                for i, el in enumerate(elements):
                    if isinstance(el, Step) and el.step_id == decision.after_step:
                        elements.insert(i + 1, decision)
                        inserted = True
                        break

            # Secondary: insert before yes-target step
            if not inserted:
                yes_target_id = self._match_yes_target(decision.yes_path, model.steps)
                if yes_target_id:
                    for i, el in enumerate(elements):
                        if isinstance(el, Step) and el.step_id == yes_target_id:
                            elements.insert(i, decision)
                            inserted = True
                            break

            # Fallback: numeric suffix (insert after matching step)
            if not inserted:
                d_num = int("".join(filter(str.isdigit, decision.step_id)) or "0")
                insert_at = len(elements)
                for i, el in enumerate(elements):
                    if isinstance(el, Step):
                        s_num_str = "".join(filter(str.isdigit, el.step_id))
                        if s_num_str and int(s_num_str) > d_num:
                            insert_at = i
                            break
                elements.insert(insert_at, decision)

        return elements

    @staticmethod
    def _match_yes_target(yes_path: str, steps: list) -> str | None:
        """Match a yes_path description to a step_id."""
        if not yes_path:
            return None
        path_lower = yes_path.lower().strip()
        for s in steps:
            if s.description.lower().strip() == path_lower:
                return s.step_id
        for s in steps:
            desc = s.description.lower().strip()
            if path_lower in desc or desc in path_lower:
                return s.step_id
        return None


# ---------------------------------------------------------------------------
# Legacy function stubs retained for backward compatibility
# ---------------------------------------------------------------------------

def calculate_layout(diagram: DiagramModel) -> dict:
    """Deprecated shim — use LayoutEngine.apply() instead."""
    engine = LayoutEngine()
    engine.apply(diagram)
    return {}


def calculate_swimlane_bounds(actors: list[str]) -> dict:
    """Deprecated shim — no-op."""
    return {}


def route_connectors(connections: list, positions: dict) -> dict:
    """Deprecated shim — connector routing is handled by VisioExporter."""
    pass
