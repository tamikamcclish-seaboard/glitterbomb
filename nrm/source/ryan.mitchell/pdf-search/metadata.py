"""
Contract metadata extraction module.
Extracts structured fields from legal contract PDFs:
  - Project Name
  - Description
  - Location (city, state)
  - Costs (dollar amounts with short descriptions)

Uses regex + heuristic patterns. Analyzes all pages but prioritizes
the first few pages where contract metadata typically appears.
"""

import json
import logging
import re
from typing import Optional

logger = logging.getLogger(__name__)

# ─── Known Seaboard / plant locations ───────────────────────────────────────
# Add plant cities here for priority matching
KNOWN_LOCATIONS = [
    "Guymon, OK",
    "Guymon, Oklahoma",
    "St. Joseph, MO",
    "St. Joseph, Missouri",
    "Merriam, KS",
    "Merriam, Kansas",
    "Shawnee Mission, KS",
    "Shawnee Mission, Kansas",
    "Oklahoma City, OK",
    "Oklahoma City, Oklahoma",
    "Hennessey, OK",
    "Hennessey, Oklahoma",
    "Leoti, KS",
    "Leoti, Kansas",
    "Hugoton, KS",
    "Hugoton, Kansas",
    "Liberal, KS",
    "Liberal, Kansas",
    "Forgan, OK",
    "Forgan, Oklahoma",
    "Missoula, MT",
    "Missoula, Montana",
    "Salmon, ID",
    "Salmon, Idaho",
    "Darwin, MN",
    "Darwin, Minnesota",
    "Milan, MO",
    "Milan, Missouri",
]

# US state abbreviations for general city/state matching
US_STATES = (
    "AL|AK|AZ|AR|CA|CO|CT|DE|FL|GA|HI|ID|IL|IN|IA|KS|KY|LA|ME|MD|MA|MI|MN|MS|"
    "MO|MT|NE|NV|NH|NJ|NM|NY|NC|ND|OH|OK|OR|PA|RI|SC|SD|TN|TX|UT|VT|VA|WA|WV|WI|WY"
)


# ─── Project Name Extraction ───────────────────────────────────────────────

# Patterns that often precede project names in contracts
_PROJECT_NAME_PATTERNS = [
    # "Project Name: Guymon Plant Expansion"
    r'(?:project\s*name|project\s*title)\s*[:\-–]\s*(.+?)(?:\n|$)',
    # "Project: Boiler Replacement Phase 2"
    r'(?:^|\n)\s*project\s*[:\-–]\s*(.+?)(?:\n|$)',
    # "RE: Guymon WWTP Upgrade"
    r'(?:^|\n)\s*re\s*[:\-–]\s*(.+?)(?:\n|$)',
    # "Subject: Conveyor System Modernization"
    r'(?:^|\n)\s*subject\s*[:\-–]\s*(.+?)(?:\n|$)',
    # "Contract for Guymon Rendering Facility"
    r'(?:contract|agreement)\s+(?:for|regarding)\s+(.+?)(?:\n|\.)',
    # "PROPOSAL FOR: Waste Treatment Plant"
    r'proposal\s+for\s*[:\-–]?\s*(.+?)(?:\n|$)',
    # "Work Order: WO-2025-0142 – Chiller Replacement"
    r'work\s*order\s*[:\-–#]\s*(?:\S+\s*[\-–]\s*)?(.+?)(?:\n|$)',
    # "Scope: HVAC Installation Building 4"
    r'(?:^|\n)\s*scope\s*[:\-–]\s*(.+?)(?:\n|$)',
]

_PROJECT_NAME_RE = [re.compile(p, re.IGNORECASE | re.MULTILINE) for p in _PROJECT_NAME_PATTERNS]


def extract_project_name(pages_text: list[str]) -> Optional[str]:
    """
    Extract the project name from contract text.
    Prioritizes the first 3 pages where metadata usually appears.
    """
    # Search priority pages first, then remaining
    priority_text = "\n".join(pages_text[:3])
    remaining_text = "\n".join(pages_text[3:]) if len(pages_text) > 3 else ""

    for text_block in [priority_text, remaining_text]:
        for pattern in _PROJECT_NAME_RE:
            match = pattern.search(text_block)
            if match:
                name = match.group(1).strip()
                # Clean up: remove trailing punctuation, limit length
                name = re.sub(r'[,;]+$', '', name).strip()
                if 3 <= len(name) <= 200:
                    return name

    return None


# ─── Description Extraction ────────────────────────────────────────────────

_DESCRIPTION_PATTERNS = [
    # "Scope of Work: ..." or "Scope of Services: ..."
    r'scope\s+of\s+(?:work|services)\s*[:\-–]\s*(.+?)(?:\n\n|\n(?=[A-Z\d]))',
    # "Description: ..."
    r'(?:^|\n)\s*description\s*[:\-–]\s*(.+?)(?:\n\n|\n(?=[A-Z\d]))',
    # "Project Description: ..."
    r'project\s+description\s*[:\-–]\s*(.+?)(?:\n\n|\n(?=[A-Z\d]))',
    # "Overview: ..."
    r'(?:^|\n)\s*overview\s*[:\-–]\s*(.+?)(?:\n\n|\n(?=[A-Z\d]))',
    # "Purpose: ..."
    r'(?:^|\n)\s*purpose\s*[:\-–]\s*(.+?)(?:\n\n|\n(?=[A-Z\d]))',
    # "Summary: ..."
    r'(?:^|\n)\s*summary\s*[:\-–]\s*(.+?)(?:\n\n|\n(?=[A-Z\d]))',
]

_DESCRIPTION_RE = [re.compile(p, re.IGNORECASE | re.MULTILINE | re.DOTALL) for p in _DESCRIPTION_PATTERNS]


def _generate_fallback_description(pages_text: list[str]) -> Optional[str]:
    """
    Generate a brief (~30 word) summary from the first page text when
    regex-based description extraction fails.  Heuristic approach:
    skips short lines, all-caps headers, and page numbers, then takes
    the first ~30 words of the remaining prose.
    """
    if not pages_text:
        return None

    # Combine first 2 pages for more context
    text = "\n".join(pages_text[:2])

    lines = text.split("\n")
    meaningful_lines = []
    for line in lines:
        stripped = line.strip()
        # Skip empty, very short, all-caps headers, page numbers
        if len(stripped) < 15:
            continue
        if stripped.isupper() and len(stripped) < 80:
            continue
        if re.match(r'^(page\s+\d+|^\d+$)', stripped, re.IGNORECASE):
            continue
        meaningful_lines.append(stripped)

    if not meaningful_lines:
        return None

    combined = " ".join(meaningful_lines)
    combined = re.sub(r'\s+', ' ', combined).strip()
    words = combined.split()
    if len(words) < 5:
        return None

    summary_words = words[:30]
    summary = " ".join(summary_words)

    # Try to end at a sentence boundary
    if len(words) > 30:
        last_period = summary.rfind('.')
        if last_period > len(summary) // 2:
            summary = summary[:last_period + 1]
        else:
            summary += "..."

    return summary


def extract_description(pages_text: list[str]) -> Optional[str]:
    """
    Extract the project/contract description.
    Looks for scope of work, description sections, etc.
    """
    # Focus on first 5 pages
    search_text = "\n".join(pages_text[:5])

    for pattern in _DESCRIPTION_RE:
        match = pattern.search(search_text)
        if match:
            desc = match.group(1).strip()
            # Clean up multi-line descriptions
            desc = re.sub(r'\s+', ' ', desc).strip()
            # Truncate if very long (take first ~500 chars at sentence boundary)
            if len(desc) > 500:
                cutoff = desc[:500].rfind('.')
                if cutoff > 100:
                    desc = desc[:cutoff + 1]
                else:
                    desc = desc[:500] + "..."
            if len(desc) >= 10:
                return desc

    # Fallback: generate a brief summary from first-page text (~30 words)
    return _generate_fallback_description(pages_text)


# ─── Location Extraction ───────────────────────────────────────────────────

def extract_location(pages_text: list[str]) -> Optional[str]:
    """
    Extract the project/plant location.
    Checks for known Seaboard plant locations first, then general city/state patterns.
    """
    full_text = "\n".join(pages_text[:5])
    text_lower = full_text.lower()

    # Check known locations first (highest priority)
    for loc in KNOWN_LOCATIONS:
        if loc.lower() in text_lower:
            # Normalize to City, ST format
            return _normalize_location(loc)

    # General US City, State pattern: "Springfield, IL" or "Springfield, Illinois"
    city_state_re = re.compile(
        rf'\b([A-Z][a-zA-Z\.\s]{{1,30}}),\s*({US_STATES})\b'
    )
    match = city_state_re.search(full_text)
    if match:
        city = match.group(1).strip()
        state = match.group(2).strip()
        # Filter out false positives (common non-location phrases)
        if city.lower() not in {"section", "article", "page", "item", "part", "date", "no", "inc", "rev"}:
            return f"{city}, {state}"

    # Look for "located in/at ..."
    located_re = re.compile(
        r'(?:located|situated)\s+(?:in|at|near)\s+([A-Z][a-zA-Z\.\s]{1,30},\s*[A-Z]{2})',
        re.IGNORECASE
    )
    match = located_re.search(full_text)
    if match:
        return match.group(1).strip()

    # Look for address patterns: "123 Main St, City, ST 12345"
    address_re = re.compile(
        rf'\d+\s+[A-Za-z\.\s]+,\s*([A-Z][a-zA-Z\.\s]{{1,25}}),\s*({US_STATES})\s*\d{{5}}'
    )
    match = address_re.search(full_text)
    if match:
        return f"{match.group(1).strip()}, {match.group(2).strip()}"

    return None


def _normalize_location(loc: str) -> str:
    """Normalize location to 'City, ST' format."""
    # Map full state names to abbreviations for known locations
    state_map = {
        "oklahoma": "OK", "missouri": "MO", "kansas": "KS",
        "montana": "MT", "idaho": "ID", "minnesota": "MN",
        "texas": "TX", "iowa": "IA", "nebraska": "NE",
        "colorado": "CO", "arkansas": "AR",
    }
    parts = [p.strip() for p in loc.split(",")]
    if len(parts) == 2:
        city = parts[0]
        state = parts[1]
        # If state is full name, convert to abbreviation
        state_lower = state.lower()
        if state_lower in state_map:
            state = state_map[state_lower]
        return f"{city}, {state}"
    return loc


# ─── Cost Extraction ───────────────────────────────────────────────────────

def extract_costs(pages_text: list[str]) -> list[dict]:
    """
    Extract dollar amounts and their context (3-4 word description).
    Returns a list of dicts: [{"amount": "$1,250,000.00", "description": "Total contract value"}]
    """
    full_text = "\n".join(pages_text)
    costs = []
    seen_amounts = set()

    # Dollar amount regex: $X, $X.XX, $X,XXX.XX, etc.
    dollar_re = re.compile(
        r'(\$\s*[\d,]+(?:\.\d{1,2})?)'
    )

    for match in dollar_re.finditer(full_text):
        amount_str = match.group(1).replace(" ", "")

        # Skip tiny amounts (likely not contract costs) and duplicates
        try:
            numeric = float(amount_str.replace("$", "").replace(",", ""))
            if numeric < 100:
                continue
        except ValueError:
            continue

        if amount_str in seen_amounts:
            continue
        seen_amounts.add(amount_str)

        # Extract surrounding context for description
        start = max(0, match.start() - 120)
        end = min(len(full_text), match.end() + 60)
        context = full_text[start:end]

        desc = _extract_cost_description(context, amount_str)

        costs.append({
            "amount": amount_str,
            "description": desc,
        })

    # Sort by dollar value descending (largest first)
    costs.sort(key=lambda c: float(c["amount"].replace("$", "").replace(",", "")), reverse=True)

    # Limit to top 15 cost items to avoid noise
    return costs[:15]


def _extract_cost_description(context: str, amount: str) -> str:
    """
    Extract a 3-5 word description of what a dollar amount relates to
    from surrounding text context.
    """
    # Common patterns: "Total Contract Price: $X" → "Total Contract Price"
    # "The cost of equipment is $X" → "Cost of equipment"

    # Look for label before the amount
    before_patterns = [
        # "Total Contract Value: $"
        r'((?:[A-Za-z]+\s+){1,5})[:\-–=]\s*' + re.escape(amount),
        # "the total cost of $"
        r'(?:the\s+)?((?:[A-Za-z]+\s+){1,4})(?:of|for|is|=)\s*' + re.escape(amount),
        # "Equipment: $" or "Labor - $"
        r'([A-Za-z][A-Za-z\s]{2,30})\s*[:\-–]\s*' + re.escape(amount),
    ]

    for pattern in before_patterns:
        match = re.search(pattern, context, re.IGNORECASE)
        if match:
            desc = match.group(1).strip()
            # Clean and limit to ~5 words
            words = desc.split()
            if len(words) > 5:
                words = words[-5:]
            desc = " ".join(words)
            # Capitalize first letter
            if desc:
                desc = desc[0].upper() + desc[1:]
            return desc

    # Look for label after the amount
    after_patterns = [
        re.escape(amount) + r'\s+(?:for\s+|per\s+)?((?:[A-Za-z]+\s*){1,4})',
    ]
    for pattern in after_patterns:
        match = re.search(pattern, context, re.IGNORECASE)
        if match:
            desc = match.group(1).strip()
            words = desc.split()
            if len(words) > 5:
                words = words[:5]
            desc = " ".join(words)
            if desc:
                desc = desc[0].upper() + desc[1:]
            return desc

    return "Contract cost"


# ─── Main Extraction Entrypoint ────────────────────────────────────────────

def extract_metadata(pages_text: list[str]) -> dict:
    """
    Extract all contract metadata from a list of page texts.

    Args:
        pages_text: List of text strings, one per page (ordered).

    Returns:
        Dict with keys: project_name, description, location, costs
    """
    if not pages_text:
        return {
            "project_name": None,
            "description": None,
            "location": None,
            "costs": [],
        }

    project_name = extract_project_name(pages_text)
    description = extract_description(pages_text)
    location = extract_location(pages_text)
    costs = extract_costs(pages_text)

    logger.info(
        f"Metadata extracted — Project: {project_name}, Location: {location}, "
        f"Costs found: {len(costs)}"
    )

    return {
        "project_name": project_name,
        "description": description,
        "location": location,
        "costs": costs,
    }


def metadata_to_json(metadata: dict) -> str:
    """Serialize metadata dict to JSON string for DB storage."""
    return json.dumps(metadata, ensure_ascii=False)


def metadata_from_json(json_str: str) -> dict:
    """Deserialize metadata JSON string from DB."""
    if not json_str:
        return {"project_name": None, "description": None, "location": None, "costs": []}
    try:
        return json.loads(json_str)
    except (json.JSONDecodeError, TypeError):
        return {"project_name": None, "description": None, "location": None, "costs": []}
