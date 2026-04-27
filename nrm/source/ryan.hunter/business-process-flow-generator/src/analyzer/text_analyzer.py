"""
Text Analyzer — extracts business process entities from document text.
Uses LLM as primary method, falls back to rule-based extraction on failure.
"""
import json
import logging
import re
from dataclasses import dataclass, field
from typing import Optional

from ..utils.config import Config
from ..utils.exceptions import LLMError, DiagramGenerationError
from .llm_service import LLMClient

logger = logging.getLogger(__name__)


# ── Prompt templates ─────────────────────────────────────────────────────────

SYSTEM_PROMPT = """You are an expert IT Business Analyst specializing in process documentation.
Your job is to analyze business document text and extract structured process flow information.
Always respond with valid JSON only — no markdown, no explanation, just the JSON object.
If information is missing, make reasonable Business Analyst assumptions and note them."""

EXTRACTION_PROMPT_TEMPLATE = """Analyze the following business process text and extract:

1. actors: List of distinct roles or people/systems involved (e.g., ["HR Manager", "Vendor", "IT Team"])
2. trigger: The single event that starts the process (e.g., "New hire submits onboarding request")
3. steps: Ordered list of process steps (each step has an actor, description, and step_id)
4. decisions: Conditional branch points (each has a condition, yes_path description, no_path description)
5. assumptions: Any reasonable assumptions you made where information was ambiguous or missing

Rules:
- Use business-friendly language (no technical jargon)
- Number step_ids sequentially starting from 1
- Every decision must have a yes_path and no_path
- Every step must be assigned to an actor from your actors list
- Actors must be consistent (same actor, same name everywhere)

TEXT TO ANALYZE:
---
{text}
---

Respond ONLY with this JSON structure:
{{
  "actors": ["ActorName1", "ActorName2"],
  "trigger": "What starts the process",
  "steps": [
    {{"step_id": "1", "actor": "ActorName1", "description": "What this actor does"}},
    {{"step_id": "2", "actor": "ActorName2", "description": "What this actor does"}}
  ],
  "decisions": [
    {{
      "step_id": "D1",
      "condition": "Is X approved?",
      "yes_path": "Description of Yes branch",
      "no_path": "Description of No branch"
    }}
  ],
  "assumptions": [
    "Assumption 1 made by analyst",
    "Assumption 2 made by analyst"
  ]
}}"""


class TextAnalyzer:
    """
    Analyzes business document text using LLM to extract process entities.
    Falls back to rule-based extraction if LLM fails.
    """

    def __init__(self, config: Config):
        self.config = config
        self.llm_client = LLMClient(config)

    def analyze(self, text: str) -> dict:
        """
        Extract process entities from text.

        Args:
            text: cleaned document text

        Returns:
            dict with keys: actors, trigger, steps, decisions, assumptions

        Raises:
            DiagramGenerationError if both LLM and fallback fail
        """
        if not text or not text.strip():
            raise DiagramGenerationError(
                issue_type="empty_input",
                message="Cannot analyze empty text"
            )

        raw_provider = self.config.llm_provider
        provider = raw_provider.value if hasattr(raw_provider, "value") else str(raw_provider)

        logger.info(f"Analyzing text ({len(text)} chars) with LLM provider={provider}")

        # If LLM provider is "none", skip directly to rule-based extraction
        if provider == "none":
            logger.info("LLM provider is 'none' — using rule-based extraction only.")
            try:
                result = self._extract_with_rules(text)
                result["assumptions"].append(
                    "Rule-based extraction was used (no LLM provider configured). "
                    "Review the output and refine as needed."
                )
                logger.info("Rule-based extraction completed.")
                return result
            except Exception as e:
                raise DiagramGenerationError(
                    issue_type="extraction_failure",
                    message=f"Rule-based extraction failed: {e}"
                )

        # Try LLM extraction first
        try:
            result = self._extract_with_llm(text)
            self._validate_entities(result)
            logger.info(
                f"LLM extraction succeeded: {len(result['actors'])} actors, "
                f"{len(result['steps'])} steps, {len(result['decisions'])} decisions"
            )
            return result
        except LLMError as e:
            logger.warning(f"LLM extraction failed: {e}. Falling back to rule-based extraction.")
        except (json.JSONDecodeError, KeyError, ValueError) as e:
            logger.warning(f"LLM returned invalid JSON: {e}. Falling back to rule-based extraction.")

        # Fallback: rule-based extraction
        try:
            result = self._extract_with_rules(text)
            result["assumptions"].append(
                "LLM extraction was unavailable; process entities were extracted using keyword rules. "
                "Review the output carefully and refine steps that may be incorrectly inferred."
            )
            logger.info("Rule-based fallback extraction completed.")
            return result
        except Exception as e:
            raise DiagramGenerationError(
                issue_type="extraction_failure",
                message=f"Both LLM and rule-based extraction failed: {e}"
            )

    def _extract_with_llm(self, text: str) -> dict:
        """Call LLM and parse structured JSON response."""
        prompt = EXTRACTION_PROMPT_TEMPLATE.format(text=text[:8000])  # Limit input size

        raw_response = self.llm_client.complete(
            system_prompt=SYSTEM_PROMPT,
            user_prompt=prompt,
            max_tokens=3000
        )

        # Strip any accidental markdown code fences
        cleaned = raw_response.strip()
        if cleaned.startswith("```"):
            cleaned = re.sub(r"^```(?:json)?\s*", "", cleaned)
            cleaned = re.sub(r"\s*```$", "", cleaned)

        return json.loads(cleaned)

    def _validate_entities(self, entities: dict) -> None:
        """Validate extracted entities have required fields and minimum content."""
        required_keys = {"actors", "trigger", "steps", "decisions", "assumptions"}
        missing = required_keys - set(entities.keys())
        if missing:
            raise ValueError(f"LLM response missing required keys: {missing}")

        if not entities["actors"]:
            raise ValueError("No actors extracted from document")

        if not entities["steps"]:
            raise ValueError("No process steps extracted from document")

        for step in entities["steps"]:
            if not all(k in step for k in ("step_id", "actor", "description")):
                raise ValueError(f"Step missing required fields: {step}")

        for decision in entities["decisions"]:
            if not all(k in decision for k in ("condition", "yes_path", "no_path")):
                raise ValueError(f"Decision missing required fields: {decision}")

    # ── Rule-based fallback ───────────────────────────────────────────────────

    # Common business role keywords
    ACTOR_KEYWORDS = [
        "manager", "director", "team", "department", "officer", "representative",
        "analyst", "coordinator", "specialist", "admin", "administrator",
        "supervisor", "hr", "it", "finance", "legal", "procurement",
        "vendor", "supplier", "client", "customer", "employee", "applicant",
        "approver", "reviewer", "stakeholder", "system", "user"
    ]

    # Words that indicate a process step
    STEP_VERBS = [
        "submit", "review", "approve", "reject", "notify", "send", "receive",
        "check", "verify", "validate", "process", "complete", "create", "update",
        "escalate", "assign", "confirm", "request", "provide", "evaluate",
        "sign", "authorize", "initiate", "prepare", "schedule", "conduct",
        "provision",
    ]

    # Lines that are structured headers or decision branches — skip in step detection
    _STRUCTURED_SKIP = [
        re.compile(r'^Process\s*:', re.IGNORECASE),
        re.compile(r'^Actors\s*:', re.IGNORECASE),
        re.compile(r'^Trigger\s*:', re.IGNORECASE),
        re.compile(r'^Steps\s*:$', re.IGNORECASE),
        re.compile(r'^Decisions?\s*[:(]', re.IGNORECASE),
        re.compile(r'^-?\s*(Yes|No)\s*:', re.IGNORECASE),
        # Inline decision: "- Question? ... Yes: ... / No: ..."
        re.compile(r'^-\s+.+\?.*Yes\s*:', re.IGNORECASE),
    ]

    def _extract_with_rules(self, text: str) -> dict:
        """
        Rule-based entity extraction using keyword matching and sentence analysis.
        Used as fallback when LLM is unavailable.
        """
        # Extract decisions from raw lines BEFORE sentence splitting,
        # because _split_sentences breaks on '?' mid-line.
        raw_lines = [line.strip() for line in text.split('\n') if len(line.strip()) > 5]
        decisions = self._detect_decisions(raw_lines, [])

        sentences = self._split_sentences(text)

        # Prefer explicit "Actors:" line if present
        explicit_actors = self._parse_explicit_actors(text)
        actors = explicit_actors if explicit_actors else self._detect_actors(sentences)

        # Prefer explicit "Trigger:" line if present
        explicit_trigger = self._parse_explicit_trigger(text)
        trigger = explicit_trigger if explicit_trigger else self._detect_trigger(sentences)

        # Use raw lines for step detection when input is structured (has
        # numbered steps like "1. Actor: ..."). _split_sentences splits on
        # "." after the number, stripping the numbering that _detect_steps
        # relies on for the is_numbered check.
        step_input = raw_lines if any(re.match(r'^\d+[.)\s]+', l) for l in raw_lines) else sentences
        steps = self._detect_steps(step_input, actors)

        # If raw-line parsing found decisions, use those; otherwise retry
        # with sentence-split results (for unstructured input).
        if not decisions:
            decisions = self._detect_decisions(sentences, steps)

        return {
            "actors": actors,
            "trigger": trigger,
            "steps": steps,
            "decisions": decisions,
            "assumptions": [
                "Actors were identified using common business role keywords.",
                "The trigger was inferred from the first action sentence in the document.",
                "Steps were extracted from sentences containing action verbs.",
                "Review and refine the output — rule-based extraction may miss context-specific roles."
            ]
        }

    def _parse_explicit_actors(self, text: str) -> list[str] | None:
        """Extract actors from an explicit 'Actors:' line if present."""
        for line in text.split('\n'):
            m = re.match(r'^Actors\s*:\s*(.+)', line.strip(), re.IGNORECASE)
            if m:
                actors = [a.strip() for a in m.group(1).split(',')]
                return [a for a in actors if a][:10]
        return None

    def _parse_explicit_trigger(self, text: str) -> str | None:
        """Extract trigger from an explicit 'Trigger:' line if present."""
        for line in text.split('\n'):
            m = re.match(r'^Trigger\s*:\s*(.+)', line.strip(), re.IGNORECASE)
            if m:
                val = m.group(1).strip()
                return val[:200] if val else None
        return None

    def _split_sentences(self, text: str) -> list[str]:
        """Split text into sentences."""
        raw = re.split(r'(?<=[.!?])\s+|\n', text)
        return [s.strip() for s in raw if len(s.strip()) > 10]

    def _detect_actors(self, sentences: list[str]) -> list[str]:
        """Detect actor names using capitalized word patterns and keyword matching."""
        actors = set()
        for sentence in sentences:
            # Match capitalized words/phrases (potential proper nouns = roles)
            caps = re.findall(r'\b[A-Z][a-zA-Z]+(?: [A-Z][a-zA-Z]+)*\b', sentence)
            for cap in caps:
                # Filter out sentence starters and short words
                lower = cap.lower()
                if any(kw in lower for kw in self.ACTOR_KEYWORDS) and len(cap) > 2:
                    actors.add(cap)

        if not actors:
            # Ultimate fallback: label with generic actor
            actors.add("Process Owner")

        return sorted(actors)[:10]  # Cap at 10 actors

    def _detect_trigger(self, sentences: list[str]) -> str:
        """Infer the trigger from the first action sentence."""
        trigger_keywords = ["when", "upon", "after", "once", "if", "following", "start", "begin", "initiate"]
        for sentence in sentences[:5]:  # Check first 5 sentences
            lower = sentence.lower()
            if any(kw in lower for kw in trigger_keywords):
                return sentence[:200]  # Cap length
        return sentences[0][:200] if sentences else "Process initiated"

    def _detect_steps(self, sentences: list[str], actors: list[str]) -> list[dict]:
        """Extract process steps from action sentences."""
        steps = []
        step_num = 1
        actor_lower_map = {a.lower(): a for a in actors}

        for sentence in sentences:
            stripped = sentence.strip()

            # Skip structured header and decision-branch lines
            if any(pat.match(stripped) for pat in self._STRUCTURED_SKIP):
                continue

            # Skip fragments from sentence-split decision lines:
            # e.g. "(After step 2) Yes: ..." or "- Is ... approved?"
            if re.match(r'^\(After\s+step\s+\d+\)', stripped, re.IGNORECASE):
                continue
            if re.match(r'^-\s+.*\?$', stripped) and '?' in stripped:
                continue
            if re.match(r'^-\s+Is\s+', stripped, re.IGNORECASE):
                continue

            # Check for branch-numbered lines (e.g., "Yes-1. Actor: desc")
            branch_m = re.match(r'^(Yes|No)-(\d+)[.)\s]+', stripped, re.IGNORECASE)

            # Explicitly numbered lines (e.g., "1. Actor: description") are
            # always accepted as steps in structured input.
            is_numbered = bool(re.match(r'^\d+[.)\s]+', stripped)) or bool(branch_m)

            lower = stripped.lower()
            has_verb = any(verb in lower for verb in self.STEP_VERBS)
            if not has_verb and not is_numbered:
                continue

            # Strip leading numbering or branch prefix like "Yes-1. "
            if branch_m:
                branch_step_id = f"{branch_m.group(1).capitalize()}-{branch_m.group(2)}"
                desc = stripped[branch_m.end():].strip()
            else:
                branch_step_id = None
                desc = re.sub(r'^\d+[.)\s]+', '', stripped).strip()

            # Try to match an actor to this sentence.
            # First, check if desc starts with "Actor: " (structured input).
            assigned_actor = None
            for actor_lower, actor_name in actor_lower_map.items():
                if desc.lower().startswith(actor_lower + ':') or desc.lower().startswith(actor_lower + ' :'):
                    assigned_actor = actor_name
                    break
            # Fallback: substring match against the full line.
            if not assigned_actor:
                for actor_lower, actor_name in actor_lower_map.items():
                    if actor_lower in lower:
                        assigned_actor = actor_name
                        break
            if not assigned_actor:
                assigned_actor = actors[0] if actors else "Process Owner"

            # Strip actor prefix like "Requester: " from description
            actor_prefix_re = re.compile(
                r'^' + re.escape(assigned_actor) + r'\s*:\s*', re.IGNORECASE
            )
            desc = actor_prefix_re.sub('', desc).strip()

            # Check for routing annotation: (routes to: ...)
            routes_to = ""
            route_m = re.search(r'\(routes\s+to\s*:\s*(.+?)\)\s*$', desc)
            if route_m:
                routes_to = route_m.group(1).strip()
                desc = desc[:route_m.start()].strip()

            step_dict = {
                "step_id": branch_step_id if branch_step_id else str(step_num),
                "actor": assigned_actor,
                "description": desc[:300]
            }
            if routes_to:
                step_dict["routes_to"] = routes_to
            steps.append(step_dict)
            if not branch_step_id:
                step_num += 1

            if len(steps) > 30:  # Cap total steps (main + branch)
                break

        if not steps:
            steps.append({
                "step_id": "1",
                "actor": actors[0] if actors else "Process Owner",
                "description": "Complete process as described in the document"
            })

        return steps

    # Regex for inline decision: "- Question? (After step N) Yes: path / No: path"
    _INLINE_DECISION_RE = re.compile(
        r'^-\s+(.+?\?)'
        r'(?:\s*\(After\s+step\s+(\d+)\))?'
        r'\s*Yes\s*:\s*(.+?)'
        r'\s*/\s*No\s*:\s*(.+)$',
        re.IGNORECASE,
    )

    def _detect_decisions(self, sentences: list[str], steps: list[dict]) -> list[dict]:
        """Detect decision points from conditional sentences.

        Handles structured format ("Decision: X?" followed by "- Yes:" / "- No:"),
        inline format ("- Question? (After step N) Yes: path / No: path"),
        and falls back to keyword-based detection.
        """
        decisions = []
        decision_keywords = ["if", "whether", "approve", "reject", "yes", "no", "decision", "check"]
        d_num = 1
        used_indices: set[int] = set()  # sentences already consumed

        for i, sentence in enumerate(sentences):
            if i in used_indices:
                continue

            stripped = sentence.strip()

            # Skip branch-numbered step lines (Yes-1. / No-1. etc.)
            if re.match(r'^(Yes|No)-\d+[.)\s]+', stripped, re.IGNORECASE):
                used_indices.add(i)
                continue

            # --- Structured "Decision: ..." format ---
            # Accepts both:
            #   Decision: question (After step N)
            #   Decision (after step N): question
            condition = None
            after_step_num = None
            m = re.match(r'^Decision\s*:\s*(.+?)(?:\s*\(After\s+step\s+(\d+)\))?\s*$', stripped, re.IGNORECASE)
            if m:
                condition = m.group(1).strip()
                after_step_num = m.group(2)
            else:
                m2 = re.match(r'^Decision\s*\(\s*[Aa]fter\s+step\s+(\d+)\s*\)\s*:\s*(.+)$', stripped, re.IGNORECASE)
                if m2:
                    condition = m2.group(2).strip()
                    after_step_num = m2.group(1)
            if condition is not None:
                yes_path = "Proceed to next step"
                no_path = "Return to previous step or notify stakeholders"

                # Scan the next few sentences for Yes:/No: branches
                # (with or without leading dash)
                for j in range(i + 1, min(i + 6, len(sentences))):
                    line = sentences[j].strip()
                    ym = re.match(r'^-?\s*Yes\s*:\s*(.+)', line, re.IGNORECASE)
                    nm = re.match(r'^-?\s*No\s*:\s*(.+)', line, re.IGNORECASE)
                    if ym:
                        yes_path = ym.group(1).strip()
                        used_indices.add(j)
                    elif nm:
                        no_path = nm.group(1).strip()
                        used_indices.add(j)

                dec = {
                    "step_id": f"D{d_num}",
                    "condition": condition[:200],
                    "yes_path": yes_path[:200],
                    "no_path": no_path[:200],
                }
                if after_step_num:
                    dec["after_step"] = after_step_num
                decisions.append(dec)
                d_num += 1
                used_indices.add(i)
                if d_num > 5:
                    break
                continue

            # --- Inline "- Question? (After step N) Yes: path / No: path" ---
            im = self._INLINE_DECISION_RE.match(stripped)
            if im:
                dec = {
                    "step_id": f"D{d_num}",
                    "condition": im.group(1).strip()[:200],
                    "yes_path": im.group(3).strip()[:200],
                    "no_path": im.group(4).strip()[:200],
                }
                if im.group(2):  # captured after_step number
                    dec["after_step"] = im.group(2)
                decisions.append(dec)
                d_num += 1
                used_indices.add(i)
                if d_num > 5:
                    break
                continue

            # --- Skip bare Yes:/No: branch lines not consumed above ---
            if re.match(r'^-?\s*(Yes|No)\s*:', stripped, re.IGNORECASE):
                used_indices.add(i)
                continue

            # --- Keyword-based fallback ---
            lower = stripped.lower()
            if sum(1 for kw in decision_keywords if kw in lower) >= 2:
                decisions.append({
                    "step_id": f"D{d_num}",
                    "condition": stripped[:200],
                    "yes_path": "Proceed to next step",
                    "no_path": "Return to previous step or notify stakeholders"
                })
                d_num += 1

            if d_num > 5:  # Cap at 5 decisions
                break

        return decisions
