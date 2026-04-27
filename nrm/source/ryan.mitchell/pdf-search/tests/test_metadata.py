"""
Unit tests for metadata.py — contract metadata extraction.
All functions under test are pure (text → structured data), so no DB or files needed.
"""

import pytest
from metadata import (
    extract_project_name,
    extract_description,
    extract_location,
    extract_costs,
    extract_metadata,
    _normalize_location,
    _extract_cost_description,
    metadata_to_json,
    metadata_from_json,
)


# ─── Project Name ──────────────────────────────────────────────────────────

class TestExtractProjectName:
    def test_project_name_colon(self):
        text = ["Project Name: Guymon Plant Boiler Replacement\nSome other text"]
        assert extract_project_name(text) == "Guymon Plant Boiler Replacement"

    def test_project_title(self):
        text = ["Project Title: HVAC Upgrade Phase 2\nMore text"]
        assert extract_project_name(text) == "HVAC Upgrade Phase 2"

    def test_re_prefix(self):
        text = ["RE: Conveyor System Modernization\nBody text here"]
        assert extract_project_name(text) == "Conveyor System Modernization"

    def test_subject_prefix(self):
        text = ["Subject: Wastewater Treatment Plant Expansion\nDetails follow"]
        assert extract_project_name(text) == "Wastewater Treatment Plant Expansion"

    def test_contract_for(self):
        text = ["This is a contract for Rendering Facility Upgrade.\nMore details."]
        assert extract_project_name(text) is not None
        assert "Rendering Facility Upgrade" in extract_project_name(text)

    def test_no_match(self):
        text = ["This is just random text with no project name patterns."]
        assert extract_project_name(text) is None

    def test_priority_pages(self):
        """Should find the name on the first 3 pages even if later pages have text."""
        pages = [
            "Cover page",
            "Project Name: Found On Page Two",
            "More content",
            "Project Name: Found On Page Four (should not be preferred)",
        ]
        result = extract_project_name(pages)
        assert result == "Found On Page Two"

    def test_too_short_rejected(self):
        text = ["Project Name: AB\nSome text"]
        assert extract_project_name(text) is None  # < 3 chars


# ─── Description ────────────────────────────────────────────────────────────

class TestExtractDescription:
    def test_scope_of_work(self):
        text = [
            "Scope of Work: Replace existing boiler units in Building 4 with "
            "three new high-efficiency condensing boilers.\n\nSection 2 — Terms"
        ]
        result = extract_description(text)
        assert result is not None
        assert "boiler" in result.lower()

    def test_description_label(self):
        text = ["Description: Quarterly maintenance of conveyor systems.\n\nOther stuff"]
        result = extract_description(text)
        assert result is not None
        assert "conveyor" in result.lower()

    def test_no_match_returns_fallback(self):
        """When no regex matches, fallback summary is generated from text."""
        text = ["Just a paragraph of unstructured text without description labels."]
        result = extract_description(text)
        # Fallback description should contain some of the original text
        assert result is not None
        assert "unstructured" in result.lower()

    def test_no_match_truly_empty(self):
        """Truly empty / too-short text returns None even with fallback."""
        assert extract_description([""]) is None
        assert extract_description(["Short."]) is None

    def test_truncation(self):
        """Very long descriptions should be truncated to ~500 chars."""
        long_text = "Scope of Work: " + ("word " * 200) + "\n\nNext Section"
        result = extract_description([long_text])
        assert result is not None
        assert len(result) <= 510  # 500 + some margin for "..."


# ─── Location ──────────────────────────────────────────────────────────────

class TestExtractLocation:
    def test_known_location_guymon(self):
        text = ["Contract for work at the Guymon, OK plant."]
        assert extract_location(text) == "Guymon, OK"

    def test_known_location_st_joseph(self):
        text = ["Facility located in St. Joseph, Missouri area"]
        result = extract_location(text)
        assert result is not None
        assert "St. Joseph" in result

    def test_general_city_state(self):
        text = ["The project site is in Tulsa, OK near the river."]
        result = extract_location(text)
        assert result is not None
        assert "Tulsa" in result

    def test_no_match(self):
        text = ["No location information in this text at all."]
        assert extract_location(text) is None

    def test_filters_false_positives(self):
        """Common words like 'Section' or 'Article' followed by state abbreviations should be filtered."""
        text = ["Section, AL is not a real location reference."]
        result = extract_location(text)
        assert result is None


class TestNormalizeLocation:
    def test_abbreviation_kept(self):
        assert _normalize_location("Guymon, OK") == "Guymon, OK"

    def test_full_state_converted(self):
        result = _normalize_location("Guymon, Oklahoma")
        assert result == "Guymon, OK"


# ─── Costs ──────────────────────────────────────────────────────────────────

class TestExtractCosts:
    def test_finds_dollar_amounts(self):
        text = ["Total Contract Value: $1,250,000.00\nEquipment Cost: $875,000.00"]
        costs = extract_costs(text)
        assert len(costs) >= 2
        amounts = [c["amount"] for c in costs]
        assert "$1,250,000.00" in amounts
        assert "$875,000.00" in amounts

    def test_skips_tiny_amounts(self):
        text = ["Item price: $5.00 and total: $50,000.00"]
        costs = extract_costs(text)
        amounts = [c["amount"] for c in costs]
        assert "$5.00" not in amounts
        assert "$50,000.00" in amounts

    def test_sorted_descending(self):
        text = ["First: $100.00\nSecond: $500,000.00\nThird: $10,000.00"]
        costs = extract_costs(text)
        values = [float(c["amount"].replace("$", "").replace(",", "")) for c in costs]
        assert values == sorted(values, reverse=True)

    def test_deduplicates(self):
        text = ["Price: $10,000.00 repeated $10,000.00 again"]
        costs = extract_costs(text)
        amounts = [c["amount"] for c in costs]
        assert amounts.count("$10,000.00") == 1

    def test_caps_at_15(self):
        lines = [f"Item {i}: ${(i+1)*1000:,.2f}" for i in range(20)]
        text = ["\n".join(lines)]
        costs = extract_costs(text)
        assert len(costs) <= 15

    def test_description_extraction(self):
        text = ["Equipment Cost: $875,000.00"]
        costs = extract_costs(text)
        matched = [c for c in costs if c["amount"] == "$875,000.00"]
        assert len(matched) == 1
        assert matched[0]["description"]  # should have some description

    def test_no_costs(self):
        text = ["This document contains no dollar amounts whatsoever."]
        assert extract_costs(text) == []


class TestExtractCostDescription:
    def test_label_before(self):
        desc = _extract_cost_description("Total Contract Value: $1,000.00 blah", "$1,000.00")
        assert desc  # should extract something
        assert len(desc) > 0

    def test_fallback(self):
        desc = _extract_cost_description("random text $500.00 more text", "$500.00")
        # May return "Contract cost" default or attempt to extract
        assert isinstance(desc, str)


# ─── Full extract_metadata ─────────────────────────────────────────────────

class TestExtractMetadata:
    def test_empty_pages(self):
        meta = extract_metadata([])
        assert meta["project_name"] is None
        assert meta["description"] is None
        assert meta["location"] is None
        assert meta["costs"] == []

    def test_full_contract(self):
        from tests.conftest import CONTRACT_TEXT_PAGE1, CONTRACT_TEXT_PAGE2
        meta = extract_metadata([CONTRACT_TEXT_PAGE1, CONTRACT_TEXT_PAGE2])

        assert meta["project_name"] is not None
        assert "Boiler" in meta["project_name"] or "Guymon" in meta["project_name"]
        assert meta["location"] is not None
        assert "Guymon" in meta["location"]
        assert len(meta["costs"]) >= 2  # At least $1.25M and $875K

    def test_return_structure(self):
        meta = extract_metadata(["Some text"])
        assert set(meta.keys()) == {"project_name", "description", "location", "costs"}


# ─── JSON serialization ────────────────────────────────────────────────────

class TestMetadataJson:
    def test_roundtrip(self):
        original = {
            "project_name": "Test",
            "description": "Desc",
            "location": "City, ST",
            "costs": [{"amount": "$100.00", "description": "Item"}],
        }
        json_str = metadata_to_json(original)
        restored = metadata_from_json(json_str)
        assert restored == original

    def test_from_empty_string(self):
        result = metadata_from_json("")
        assert result["project_name"] is None
        assert result["costs"] == []

    def test_from_invalid_json(self):
        result = metadata_from_json("{invalid json!!")
        assert result["project_name"] is None

    def test_from_none(self):
        result = metadata_from_json(None)
        assert result["project_name"] is None
