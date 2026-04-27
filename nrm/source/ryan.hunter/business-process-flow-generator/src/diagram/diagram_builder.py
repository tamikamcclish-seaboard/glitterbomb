"""
Diagram Builder — converts TextAnalyzer entity dict into a DiagramModel.
Assigns actors to swimlanes, sequences steps, and builds edges.
"""
import logging
from typing import Optional

from .diagram_model import Actor, Step, Decision, Edge, DiagramModel
from .layout import LayoutEngine
from ..utils.exceptions import DiagramGenerationError

logger = logging.getLogger(__name__)


class DiagramBuilder:
    """
    Builds a DiagramModel from TextAnalyzer entity extraction output.

    Input (entities dict):
        actors: list[str]
        trigger: str
        steps: list[{step_id, actor, description}]
        decisions: list[{step_id, condition, yes_path, no_path}]
        assumptions: list[str]

    Output:
        DiagramModel with coordinates calculated for Visio export
    """

    # Synthetic IDs for start/end nodes
    START_ID = "START"
    END_ID = "END"

    def __init__(self, entities: dict):
        self.entities = entities
        self._validate_input(entities)

    def _validate_input(self, entities: dict) -> None:
        required = {"actors", "trigger", "steps"}
        missing = required - set(entities.keys())
        if missing:
            raise DiagramGenerationError(
                issue_type="invalid_entities",
                message=f"Entity dict missing required keys: {missing}"
            )
        if not entities["actors"]:
            raise DiagramGenerationError(
                issue_type="no_actors",
                message="Cannot build diagram: no actors were extracted"
            )
        if not entities["steps"]:
            raise DiagramGenerationError(
                issue_type="no_steps",
                message="Cannot build diagram: no process steps were extracted"
            )

    def build(self) -> DiagramModel:
        """Main entry point: build and return a fully laid-out DiagramModel."""
        logger.info("Building diagram model...")

        # 1. Create actors with swimlane assignment
        actors = self._build_actors()

        # 2. Create start/end sentinel steps
        start_step, end_step = self._build_sentinels(actors)

        # 3. Build process steps
        steps = [start_step] + self._build_steps(actors) + [end_step]

        # 4. Build decision nodes
        decisions = self._build_decisions()

        # 5. Build edges (sequential + decision branches)
        edges = self._build_edges(steps, decisions, actors)

        # 6. Assemble the model
        model = DiagramModel(
            title=self._infer_title(),
            trigger=self.entities.get("trigger", "Process initiated"),
            actors=actors,
            steps=steps,
            decisions=decisions,
            edges=edges,
            assumptions=self.entities.get("assumptions", [])
        )

        # 7. Compute layout (x/y coordinates)
        layout = LayoutEngine()
        layout.apply(model)

        # 8. Validate and log warnings
        warnings = model.validate()
        for w in warnings:
            logger.warning(f"Diagram validation: {w}")

        logger.info(
            f"Diagram built: {len(actors)} actors, {len(steps)} steps, "
            f"{len(decisions)} decisions, {len(edges)} edges, {len(warnings)} warnings"
        )
        return model

    def _build_actors(self) -> list[Actor]:
        seen = {}
        for i, name in enumerate(self.entities["actors"]):
            name = name.strip()
            if name and name not in seen:
                seen[name] = Actor(name=name, swimlane_index=len(seen))
        return list(seen.values())

    def _build_sentinels(self, actors: list[Actor]) -> tuple[Step, Step]:
        first_actor = actors[0].name if actors else "Process"
        trigger = self.entities.get("trigger", "").strip()
        start = Step(
            step_id=self.START_ID,
            actor_name=first_actor,
            description=trigger if trigger else "Start",
            order=0,
            shape_type="start"
        )
        end = Step(
            step_id=self.END_ID,
            actor_name=first_actor,
            description="End",
            order=9999,
            shape_type="end"
        )
        return start, end

    def _build_steps(self, actors: list[Actor]) -> list[Step]:
        actor_names = {a.name for a in actors}
        steps = []
        for i, raw in enumerate(self.entities["steps"]):
            actor = raw.get("actor", actors[0].name).strip()
            # Normalize actor to known list (fuzzy match by substring)
            if actor not in actor_names:
                actor = self._fuzzy_match_actor(actor, actor_names) or actors[0].name

            steps.append(Step(
                step_id=str(raw["step_id"]),
                actor_name=actor,
                description=raw.get("description", "")[:300],
                order=i + 1,
                routes_to=raw.get("routes_to", ""),
            ))
        return steps

    def _build_decisions(self) -> list[Decision]:
        decisions = []
        for raw in self.entities.get("decisions", []):
            decisions.append(Decision(
                step_id=str(raw["step_id"]),
                condition=raw.get("condition", "")[:200],
                yes_path=raw.get("yes_path", "Yes")[:200],
                no_path=raw.get("no_path", "No")[:200],
                after_step=str(raw.get("after_step", ""))
            ))
        return decisions

    def _build_edges(self, steps: list[Step], decisions: list[Decision],
                      actors: list[Actor]) -> list[Edge]:
        """
        Build edges by interleaving decisions into the sequential step flow.

        Each decision is inserted before its yes-target step (matched by
        description) so that the preceding step connects to the decision
        and the decision's Yes/No branches fan out from there.

        When a decision's No-path doesn't match an existing step, a synthetic
        task step is created with the No-path description and connected to END.
        """
        import re as _re

        edges: list[Edge] = []
        decision_map = {d.step_id: d for d in decisions}
        actor_names = {a.name for a in actors}
        synth_counter = 0

        # Build the interleaved order: step_ids and decision step_ids
        ordered = self._ordered_flow(steps, decisions)

        # Find the END step's position so we can insert synthetic steps before it
        end_idx = next(
            (i for i, s in enumerate(steps) if s.step_id == self.END_ID),
            len(steps),
        )

        for i, current_id in enumerate(ordered):
            if current_id in decision_map:
                # Decision node — emit Yes / No branch edges only
                d = decision_map[current_id]
                yes_target = self._resolve_target(d.yes_path, steps)
                no_target = self._resolve_target(d.no_path, steps)

                if not yes_target:
                    # Check if the yes_path carries inline step info (actor:desc with routing)
                    if ':' in d.yes_path and '(routes to:' in d.yes_path:
                        synth_counter += 1
                        synth_id = f"YES_{d.step_id}_{synth_counter}"
                        synth_step, synth_routes = self._make_synthetic_step(
                            synth_id, d.yes_path, synth_counter,
                            actor_names, actors, d.step_id, _re,
                        )
                        steps.insert(end_idx, synth_step)
                        end_idx += 1
                        yes_target = synth_id
                        self._add_synth_edge(
                            edges, synth_id, synth_routes,
                            decisions, steps, self.END_ID,
                        )
                    else:
                        # Fallback: the next item in ordered flow
                        yes_target = ordered[i + 1] if i + 1 < len(ordered) else self.END_ID

                if not no_target:
                    # Create a synthetic step for the No path
                    synth_counter += 1
                    synth_id = f"NO_{d.step_id}_{synth_counter}"
                    synth_step, synth_routes = self._make_synthetic_step(
                        synth_id, d.no_path, synth_counter,
                        actor_names, actors, d.step_id, _re,
                    )
                    steps.insert(end_idx, synth_step)
                    end_idx += 1  # keep END at the end
                    no_target = synth_id
                    # Route synthetic step
                    self._add_synth_edge(
                        edges, synth_id, synth_routes,
                        decisions, steps, self.END_ID,
                    )

                edges.append(Edge(from_id=current_id, to_id=yes_target, label="Yes"))
                edges.append(Edge(from_id=current_id, to_id=no_target, label="No"))
            else:
                # Regular step — connect to the next item (step or decision)
                step_obj = next((s for s in steps if s.step_id == current_id), None)
                if step_obj and step_obj.routes_to:
                    # Step has an explicit routing target (loop-back)
                    target_id = None
                    rt = step_obj.routes_to
                    # Check if routing to END
                    if rt.lower().strip() in ('end process', 'end'):
                        target_id = self.END_ID
                    # Check if routing to a decision ("Decision: <question>")
                    elif rt.lower().startswith('decision:'):
                        q = rt[len('decision:'):].strip().lower()
                        for d in decisions:
                            if d.condition.lower().strip() == q:
                                target_id = d.step_id
                                break
                    if not target_id:
                        target_id = self._resolve_target(rt, steps)
                    if target_id:
                        edges.append(Edge(from_id=current_id, to_id=target_id))
                    elif i + 1 < len(ordered):
                        edges.append(Edge(from_id=current_id, to_id=ordered[i + 1]))
                elif i + 1 < len(ordered):
                    edges.append(Edge(from_id=current_id, to_id=ordered[i + 1]))

        return edges

    def _make_synthetic_step(
        self, synth_id: str, raw_path: str, synth_counter: int,
        actor_names: set[str], actors: list[Actor],
        decision_id: str, _re,
    ) -> tuple[Step, str]:
        """Parse a decision-path string and create a synthetic Step.

        Returns (step, routes_to) where routes_to may be empty.
        The path string may contain:
          - 'Actor: description (routes to: Decision: Q?)'
        """
        desc = raw_path
        routes_to = ""

        # Extract (routes to: ...) annotation
        route_m = _re.search(r'\(routes\s+to\s*:\s*(.+?)\)\s*$', desc)
        if route_m:
            routes_to = route_m.group(1).strip()
            desc = desc[:route_m.start()].strip()

        # Extract 'Actor: description' prefix (case-insensitive match)
        actor = None
        actor_m = _re.match(r'^([^:]+?):\s+(.+)', desc)
        if actor_m:
            candidate = actor_m.group(1).strip()
            # Try exact match first, then case-insensitive
            if candidate in actor_names:
                actor = candidate
            else:
                for name in actor_names:
                    if name.lower() == candidate.lower():
                        actor = name
                        break
            if actor:
                desc = actor_m.group(2).strip()

        # Strip trailing "and end process" etc.
        desc = _re.sub(
            r'\s+and\s+end\s+process\s*$', '', desc,
            flags=_re.IGNORECASE,
        ).strip()
        if not desc:
            desc = raw_path

        if not actor:
            actor = self._infer_actor(desc, actor_names, actors)

        synth_step = Step(
            step_id=synth_id,
            actor_name=actor,
            description=desc[:300],
            order=9000 + synth_counter,
            shape_type="process",
            routes_to=routes_to,
        )
        synth_step._no_path_parent = decision_id  # tag for layout
        return synth_step, routes_to

    @staticmethod
    def _add_synth_edge(
        edges: list[Edge], synth_id: str, routes_to: str,
        decisions: list[Decision], steps: list[Step], end_id: str,
    ) -> None:
        """Add edge FROM a synthetic step, routing back if specified."""
        if routes_to:
            target_id = None
            if routes_to.lower().startswith('decision:'):
                q = routes_to[len('decision:'):].strip().lower()
                for d in decisions:
                    if d.condition.lower().strip().rstrip('?') == q.rstrip('?'):
                        target_id = d.step_id
                        break
            if not target_id:
                rt_lower = routes_to.lower().strip()
                # Try exact match first
                for s in steps:
                    if s.description.lower().strip() == rt_lower:
                        target_id = s.step_id
                        break
            if not target_id:
                # Try substring containment
                for s in steps:
                    desc = s.description.lower().strip()
                    if rt_lower in desc or desc in rt_lower:
                        target_id = s.step_id
                        break
            if target_id:
                edges.append(Edge(from_id=synth_id, to_id=target_id))
                return
        edges.append(Edge(from_id=synth_id, to_id=end_id))

    def _infer_actor(self, description: str, actor_names: set[str],
                     actors: list[Actor]) -> str:
        """Infer actor from a decision-path description by substring match.

        If a role name appears in the description but isn't a known actor,
        a new Actor is added to the actors list.
        """
        desc_lower = description.lower()
        for name in actor_names:
            if name.lower() in desc_lower:
                return name
        # Try to detect a capitalized role in the description
        import re
        caps = re.findall(r'\b[A-Z][a-zA-Z]+(?: [A-Z][a-zA-Z]+)*\b', description)
        for cap in caps:
            if len(cap) > 3 and cap.lower() not in {'proceed', 'return', 'escalate'}:
                actors.append(Actor(name=cap, swimlane_index=len(actors)))
                actor_names.add(cap)
                return cap
        return next(iter(actor_names)) if actor_names else "Process Owner"

    def _ordered_flow(self, steps: list[Step], decisions: list[Decision]) -> list[str]:
        """Return step_ids interleaved with decision step_ids.

        Each decision is inserted after its after_step (if provided),
        or before its yes-target step (matched by description).
        Falls back to numeric-suffix ordering.
        """
        ordered = [s.step_id for s in steps]

        for d in decisions:
            inserted = False

            # Primary: use after_step to position the decision
            if d.after_step:
                for i, sid in enumerate(ordered):
                    if sid == d.after_step:
                        ordered.insert(i + 1, d.step_id)
                        inserted = True
                        break

            # Secondary: insert before yes-target step
            if not inserted:
                yes_id = self._resolve_target(d.yes_path, steps)
                if yes_id and yes_id in ordered:
                    idx = ordered.index(yes_id)
                    ordered.insert(idx, d.step_id)
                    inserted = True

            # Fallback: insert after the step whose numeric suffix matches
            if not inserted:
                d_num = int("".join(filter(str.isdigit, d.step_id)) or "0")
                insert_at = len(ordered)
                for i, sid in enumerate(ordered):
                    s_num_str = "".join(filter(str.isdigit, sid))
                    if s_num_str and int(s_num_str) > d_num:
                        insert_at = i
                        break
                ordered.insert(insert_at, d.step_id)

        return ordered

    @staticmethod
    def _resolve_target(path_description: str, steps: list[Step]) -> Optional[str]:
        """Match a yes_path / no_path description to a step_id."""
        if not path_description:
            return None
        path_lower = path_description.lower().strip()
        # Exact match first
        for s in steps:
            if s.description.lower().strip() == path_lower:
                return s.step_id
        # Substring containment
        for s in steps:
            desc = s.description.lower().strip()
            if path_lower in desc or desc in path_lower:
                return s.step_id
        return None

    def _fuzzy_match_actor(self, candidate: str, actor_names: set[str]) -> Optional[str]:
        """Substring match: find the known actor whose name appears in candidate."""
        candidate_lower = candidate.lower()
        for name in actor_names:
            if name.lower() in candidate_lower or candidate_lower in name.lower():
                return name
        return None

    def _infer_title(self) -> str:
        trigger = self.entities.get("trigger", "")
        if trigger:
            return trigger[:60].rstrip(".!?,")
        actors = self.entities.get("actors", [])
        return f"{actors[0]} Process Flow" if actors else "Business Process Flow"
