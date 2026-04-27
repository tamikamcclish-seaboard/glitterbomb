"""
generate_test_cases.py — Reads a requirements Excel document and populates
a Seaboard Foods Testing Template with test scenarios, test cases, and a
traceability matrix.

Usage:
    python generate_test_cases.py <requirements_file> <template_file> <output_file>

The script:
  1. Reads every requirement from the "Requirements" sheet.
  2. Groups requirements by Feature into Test Scenarios (S-001, S-002, …).
  3. Generates test cases (T-001, T-002, …) for each requirement.
  4. Populates the "Test Scenarios & Cases" tab.
  5. Populates the "Tracability Matrix" tab.
  6. Saves a new Excel file (never overwrites the template).
"""

import sys
import json
import os
from copy import copy
from openpyxl import load_workbook
from openpyxl.utils import get_column_letter
from openpyxl.worksheet.datavalidation import DataValidation
from openpyxl.styles import Alignment


# ---------------------------------------------------------------------------
# 1. Read requirements
# ---------------------------------------------------------------------------

def read_requirements(req_path: str) -> dict:
    """Return structured requirements from the Requirements sheet."""
    wb = load_workbook(req_path, data_only=True)
    ws = wb["Requirements"]

    raw_project = ws["A1"].value or "Unknown Project"
    # Strip common prefixes like "Project ID/Name: "
    project_name = raw_project
    for prefix in ["Project ID/Name: ", "Project ID/Name:", "Project Name/ID: ", "Project Name/ID:"]:
        if project_name.startswith(prefix):
            project_name = project_name[len(prefix):].strip()
            break

    # Build a column-name-to-index map from the header row (row 2)
    # so that files with different column orderings are handled correctly.
    col_map = {}
    for cell in ws[2]:
        if cell.value:
            col_map[str(cell.value).strip().lower()] = cell.column - 1  # 0-based index

    # Resolve indices (fallback to known positions if header missing)
    idx_req      = col_map.get("req #", 0)
    idx_feature  = col_map.get("feature", 1)
    idx_story    = col_map.get("user story", 2)
    idx_given    = col_map.get("given", 3)
    idx_when     = col_map.get("when", 4)
    idx_then     = col_map.get("then", 5)
    idx_gwt      = col_map.get("given/when/then consolidated", 6)
    idx_notes    = col_map.get("notes", 7)
    idx_data     = col_map.get("data needs", 9)

    requirements = []
    for row in ws.iter_rows(min_row=3, max_row=ws.max_row, values_only=False):
        req_num = row[idx_req].value
        if req_num is None:
            continue
        req_str = str(req_num).strip()
        feature = row[idx_feature].value
        user_story = row[idx_story].value
        if user_story is None and feature is None:
            continue
        if user_story is None and req_str.endswith(".0"):
            continue
        if req_str == "NFRs":
            continue

        requirements.append({
            "req_num": req_str,
            "feature": str(feature).strip() if feature else "",
            "user_story": str(user_story).strip() if user_story else "",
            "given": str(row[idx_given].value).strip() if row[idx_given].value else "",
            "when": str(row[idx_when].value).strip() if row[idx_when].value else "",
            "then": str(row[idx_then].value).strip() if row[idx_then].value else "",
            "gwt_consolidated": str(row[idx_gwt].value).strip() if row[idx_gwt].value else "",
            "data_needs": str(row[idx_data].value).strip() if row[idx_data].value else "",
            "notes": str(row[idx_notes].value).strip() if row[idx_notes].value else "",
            "is_nfr": req_str.upper().startswith("NFR"),
        })

    wb.close()

    # Read actors
    ws_actors = wb["Actors"] if "Actors" in wb.sheetnames else None
    actors = []
    if ws_actors:
        for row in ws_actors.iter_rows(min_row=2, max_row=ws_actors.max_row, values_only=True):
            if row[0]:
                actors.append({"role": str(row[0]).strip(), "description": str(row[1]).strip() if row[1] else ""})

    return {
        "project_name": project_name,
        "requirements": requirements,
        "actors": actors,
    }


# ---------------------------------------------------------------------------
# 2. Generate test cases from requirements
# ---------------------------------------------------------------------------

def generate_test_cases(req_data: dict) -> dict:
    """
    Generate test scenarios and test cases from parsed requirements.
    Returns dict with scenarios list, test_cases list, and traceability map.
    """
    requirements = req_data["requirements"]

    # Separate functional and NFR requirements
    functional_reqs = [r for r in requirements if not r["is_nfr"]]
    nfr_reqs = [r for r in requirements if r["is_nfr"]]

    # Group functional requirements by feature
    feature_groups = {}
    feature_order = []
    for req in functional_reqs:
        feat = req["feature"]
        if feat not in feature_groups:
            feature_groups[feat] = []
            feature_order.append(feat)
        feature_groups[feat].append(req)

    scenarios = []
    test_cases = []
    traceability = {}  # req_num -> [test_case_id, ...]
    scenario_counter = 0
    tc_counter = 0

    # --- Functional requirements ---
    for feat in feature_order:
        reqs = feature_groups[feat]
        scenario_counter += 1
        scenario_id = f"S-{scenario_counter:03d}"
        scenario_desc = feat
        scenarios.append({"id": scenario_id, "description": scenario_desc})

        # Determine if this scenario needs sequence numbers
        # (more than one requirement in the feature group = ordered steps)
        needs_sequence = len(reqs) > 1

        seq = 0
        for req in reqs:
            req_num = req["req_num"]
            if req_num not in traceability:
                traceability[req_num] = []

            # --- Primary / Happy-path test case ---
            tc_counter += 1
            seq += 1
            tc_id = f"T-{tc_counter:03d}"
            description = _build_happy_path_description(req)
            expected = _build_expected_result(req)
            data_notes = _build_data_notes(req)

            # System-actor scenarios (e.g. "Workflow System") are QA;
            # human-actor scenarios are UAT.
            is_system_actor = _is_system_actor(req.get("user_story", ""))

            test_cases.append({
                "scenario_id": scenario_id,
                "scenario_desc": scenario_desc,
                "req_num": req_num,
                "tc_id": tc_id,
                "sequence": seq if needs_sequence else None,
                "description": description,
                "expected_result": expected,
                "data_notes": data_notes,
                "is_qa": is_system_actor,
            })
            traceability[req_num].append(tc_id)

            # --- Negative / QA test case ---
            neg_desc, neg_expected = _build_negative_test(req)
            if neg_desc:
                tc_counter += 1
                neg_tc_id = f"T-{tc_counter:03d}"
                test_cases.append({
                    "scenario_id": scenario_id,
                    "scenario_desc": scenario_desc,
                    "req_num": req_num,
                    "tc_id": neg_tc_id,
                    "sequence": None,
                    "description": neg_desc,
                    "expected_result": neg_expected,
                    "data_notes": "",
                    "is_qa": True,
                })
                traceability[req_num].append(neg_tc_id)

            # --- Edge-case / QA test case ---
            edge_desc, edge_expected = _build_edge_case_test(req)
            if edge_desc:
                tc_counter += 1
                edge_tc_id = f"T-{tc_counter:03d}"
                test_cases.append({
                    "scenario_id": scenario_id,
                    "scenario_desc": scenario_desc,
                    "req_num": req_num,
                    "tc_id": edge_tc_id,
                    "sequence": None,
                    "description": edge_desc,
                    "expected_result": edge_expected,
                    "data_notes": "",
                    "is_qa": True,
                })
                traceability[req_num].append(edge_tc_id)

    # --- NFR requirements (go at the bottom) ---
    if nfr_reqs:
        scenario_counter += 1
        scenario_id = f"S-{scenario_counter:03d}"
        scenario_desc = "Non-Functional Requirements"
        scenarios.append({"id": scenario_id, "description": scenario_desc})

        needs_sequence = len(nfr_reqs) > 1
        seq = 0
        for req in nfr_reqs:
            req_num = req["req_num"]
            if req_num not in traceability:
                traceability[req_num] = []

            tc_counter += 1
            seq += 1
            tc_id = f"T-{tc_counter:03d}"
            description = _build_nfr_description(req)
            expected = _build_nfr_expected(req)
            data_notes = _build_data_notes(req)

            test_cases.append({
                "scenario_id": scenario_id,
                "scenario_desc": scenario_desc,
                "req_num": req_num,
                "tc_id": tc_id,
                "sequence": seq if needs_sequence else None,
                "description": description,
                "expected_result": expected,
                "data_notes": data_notes,
                "is_qa": False,
            })
            traceability[req_num].append(tc_id)

    return {
        "project_name": req_data["project_name"],
        "scenarios": scenarios,
        "test_cases": test_cases,
        "traceability": traceability,
    }


# ---------------------------------------------------------------------------
# 3. Test-case description builders
# ---------------------------------------------------------------------------

def _is_system_actor(user_story: str) -> bool:
    """Return True when the user story's actor is the system itself
    (e.g. 'Workflow System') rather than a human role."""
    import re
    m = re.match(r"As\s+(?:a|an|the)\s+(.+?),", user_story or "", re.IGNORECASE)
    if not m:
        return False
    role = m.group(1).strip().lower()
    system_keywords = ["system", "workflow system", "automated", "scheduler"]
    return any(kw in role for kw in system_keywords)


def _convert_user_story_to_third_person(user_story: str) -> str:
    """Convert 'As a Role, I want/need to X, so that Y' to third-person."""
    import re

    # Normalise: strip trailing whitespace so the end-of-string anchor works
    story = user_story.strip().rstrip(".")

    # Pattern handles:
    #   As a/an/the <Role>[, <clause>], I want/need [to] <action>[, so that <benefit>]
    m = re.match(
        r"As\s+(?:a|an|the)\s+(.+?),\s*"           # role (greedy-minimal)
        r"(?:when\s+.+?,\s*)?"                       # optional embedded "when ..." clause
        r"I\s+(?:want|need)\s+(to\s+)?(.+?)"         # want/need [to] <action>
        r"(?:,\s*so that\s+(.+))?"                    # optional benefit
        r"$",
        story,
        re.IGNORECASE,
    )
    if m:
        role = m.group(1).strip().rstrip(",")
        has_to = m.group(2) is not None
        raw_action = m.group(3).strip().rstrip(".")
        benefit = m.group(4).strip().rstrip(".") if m.group(4) else None

        # Clean up redundant phrasing in the action
        action = re.sub(r"^be able to\s+", "", raw_action, flags=re.IGNORECASE)
        action = re.sub(r"^the ability to\s+", "", action, flags=re.IGNORECASE)
        action = re.sub(r"^a to\s+", "", action, flags=re.IGNORECASE)

        # Determine active ("can") vs. passive ("ensures") before verb fix-ups
        originally_had_to = has_to or re.match(
            r"^(be able to|the ability to|a to)\b", raw_action, re.IGNORECASE
        )

        if originally_had_to:
            verb_phrase = f"the {role} can {action}"
        else:
            # For passive: "the system to allow" → "the system allows"
            # Only replace the first "to <verb>" to avoid double conjugation
            action = re.sub(
                r"\bto (allow|continue|process|send|block)\b",
                lambda x: x.group(1) + "s", action, count=1,
            )
            verb_phrase = f"the {role} ensures {action}"

        # Replace first-person pronouns in action and benefit
        verb_phrase = re.sub(r"\bI\b", "they", verb_phrase)
        verb_phrase = re.sub(r"\bmy\b", "their", verb_phrase, flags=re.IGNORECASE)
        if benefit:
            benefit = re.sub(r"\bI\b", "they", benefit)
            benefit = re.sub(r"\bmy\b", "their", benefit, flags=re.IGNORECASE)
            return f"Verify that {verb_phrase} so that {benefit}."
        return f"Verify that {verb_phrase}."

    # Fallback: strip any leading "As a/an/the ..." if regex didn't match
    fallback = re.sub(r"^As\s+(?:a|an|the)\s+.+?,\s*", "", story, flags=re.IGNORECASE)
    return f"Verify that {fallback}."


def _build_happy_path_description(req: dict) -> str:
    """Build primary test case description in plain language (third-person)."""
    given = req["given"]
    when = req["when"]
    then = req["then"]
    user_story = req["user_story"]
    feature = req["feature"]

    # Build a plain-language sentence from the requirement pieces
    if user_story:
        return _convert_user_story_to_third_person(user_story)
    if given and when and then:
        return f"Verify that when {when} (with {given}), then {then}."
    if given and when:
        return f"Verify that when {when} (with {given}), the system behaves correctly."
    if given and then:
        return f"Verify that when {given}, then {then}."
    return f"Verify the expected behavior for {feature}."


def _build_expected_result(req: dict) -> str:
    """Build expected result from Then clause."""
    if req["then"]:
        return req["then"].strip()
    return "Verify the requirement is met as specified."


def _build_data_notes(req: dict) -> str:
    """Combine data needs and notes."""
    parts = []
    if req["data_needs"]:
        parts.append(req["data_needs"])
    if req["notes"]:
        parts.append(req["notes"])
    return " | ".join(parts) if parts else ""


def _build_negative_test(req: dict) -> tuple:
    """Build a negative test case in plain language. Returns (description, expected_result) or (None, None)."""
    given = req["given"]
    when = req["when"]
    feature = req["feature"]

    if not given and not when:
        return (None, None)

    # Build a meaningful negative test in plain language
    if "upload" in feature.lower() or "upload" in (given or "").lower():
        desc = f"Attempt to upload a file that does not meet the required conditions for {feature}."
        expected = "The file is rejected and no data is processed."
    elif "validation" in feature.lower():
        desc = f"Submit intentionally invalid data to verify that all validation rules are enforced for {feature}."
        expected = "All invalid fields are identified, the submission is rejected, and an error notification is sent."
    elif "order" in feature.lower():
        desc = f"Attempt to process an order when the prerequisites are not met for {feature}."
        expected = "The system handles the missing prerequisite gracefully without data corruption."
    elif "error" in feature.lower():
        desc = f"Trigger an error condition and verify the system handles it properly for {feature}."
        expected = "An appropriate error notification is generated and no data loss occurs."
    elif "notification" in feature.lower() or "email" in feature.lower():
        desc = f"Verify the system handles notification failures gracefully when settings are misconfigured for {feature}."
        expected = "The system fails gracefully and logs the notification failure."
    elif "approval" in feature.lower() or "approv" in (given or "").lower():
        desc = f"Attempt to proceed without the required approval and verify the system blocks it for {feature}."
        expected = "The system prevents the action and displays an appropriate message."
    elif "workflow" in feature.lower():
        desc = f"Attempt to trigger the workflow when required preconditions are not met for {feature}."
        expected = "The workflow does not proceed and the user is notified of the missing preconditions."
    elif given:
        desc = f"Verify the system handles the situation correctly when the precondition is not met for {feature} (i.e., {given[:100]} is not satisfied)."
        expected = "The system prevents the operation or handles the error gracefully."
    else:
        desc = f"Attempt an invalid action for {feature} and verify the system rejects it."
        expected = "The system rejects the invalid action and displays an appropriate message."

    return (desc, expected)


def _build_edge_case_test(req: dict) -> tuple:
    """Build an edge case test in plain language. Returns (description, expected_result) or (None, None)."""
    given = req["given"]
    then_clause = req["then"]
    feature = req["feature"]
    notes = req["notes"]

    # Only generate edge cases where there are meaningful boundaries
    if "date" in (given or "").lower() or "date" in (then_clause or "").lower():
        return (
            f"Test with boundary date values (same start and end date, past dates, far-future dates) for {feature}.",
            "The system correctly handles boundary dates without errors."
        )
    elif "price" in (given or "").lower() or "price" in (then_clause or "").lower():
        return (
            f"Test with boundary price values (zero, negative, extremely large, excessive decimals) for {feature}.",
            "The system validates price boundaries and handles them correctly."
        )
    elif "file" in (given or "").lower() or "upload" in feature.lower():
        return (
            f"Test with edge-case files (empty file, very large file, special characters in filename) for {feature}.",
            "The system handles edge-case files gracefully with appropriate error messages."
        )
    elif "email" in (then_clause or "").lower() or "notification" in feature.lower():
        return (
            f"Test notification delivery with edge cases (invalid email address, multiple recipients, very long messages) for {feature}.",
            "Notifications are delivered correctly or failures are logged appropriately."
        )
    elif notes and len(notes) > 10:
        return (
            f"Test edge case based on noted concern: {notes[:150]}",
            "The system handles the noted edge case correctly."
        )

    return (None, None)


def _build_nfr_description(req: dict) -> str:
    """Build NFR test case description in plain language."""
    if req["user_story"]:
        return f"Verify that the system meets the non-functional requirement: {req['user_story']}"
    return f"Verify non-functional requirement {req['req_num']} for {req['feature']}."


def _build_nfr_expected(req: dict) -> str:
    """Build NFR expected result."""
    if req["then"]:
        return req["then"]
    if req["user_story"]:
        return f"The system meets the non-functional requirement: {req['user_story'][:200]}"
    return "The non-functional requirement is verified as met."


# ---------------------------------------------------------------------------
# 4. Write to Testing Template
# ---------------------------------------------------------------------------

def write_testing_template(template_path: str, output_path: str, tc_data: dict):
    """Populate the Testing Template Excel and save to output_path."""
    wb = load_workbook(template_path)

    _write_scenarios_and_cases(wb, tc_data)
    _write_traceability_matrix(wb, tc_data)
    _restore_defect_dropdowns(wb)
    _fix_defect_stats(wb)

    # Reset every sheet's active cell to A1
    for ws in wb.worksheets:
        ws.sheet_view.selection = []
        ws.sheet_view.activeCell = "A1"
        ws.sheet_view.sqref = "A1"

    wb.save(output_path)
    wb.close()
    print(f"Output saved to: {output_path}")


def _write_scenarios_and_cases(wb, tc_data: dict):
    """Populate the Test Scenarios & Cases sheet."""
    ws = wb["Test Scenarios & Cases"]

    # Update project name in row 1 (A1 in this template)
    project_name = tc_data["project_name"]
    ws["A1"] = f"Project Name/ID:  {project_name}"

    # Template columns (row 2):
    #   A(1)=Test Phase, B(2)=Test Scenario ID, C(3)=Test Scenario,
    #   D(4)=Req. #, E(5)=Test Case ID, F(6)=Test Sequence,
    #   G(7)=Test Case Description,
    #   H(8)=Test Case Procedure Details (DO NOT FILL),
    #   I(9)=Expected Result, J(10)=Testers (skip),
    #   K(11)=Test Data Notes, L(12)=Approver,
    #   M(13)=Date of Last Test, N(14)=Status, O(15)=Comments

    # Headers are in row 2 — data starts at row 3
    # Clear existing data rows (3 onward)
    for row in ws.iter_rows(min_row=3, max_row=ws.max_row):
        for cell in row:
            cell.value = None

    test_cases = tc_data["test_cases"]

    # Capture formatting from row 3 (the template's first data row) to apply
    # to all populated rows, since the template only pre-formats ~22 rows.
    ref_styles = {}
    for c in range(1, 16):
        ref = ws.cell(row=3, column=c)
        ref_styles[c] = {
            "font": copy(ref.font),
            "fill": copy(ref.fill),
            "border": copy(ref.border),
            "alignment": copy(ref.alignment),
            "number_format": ref.number_format,
        }

    for i, tc in enumerate(test_cases):
        row_num = 3 + i

        # Apply reference formatting to every cell in columns A-O
        for c in range(1, 16):
            cell = ws.cell(row=row_num, column=c)
            cell.font = ref_styles[c]["font"]
            cell.fill = ref_styles[c]["fill"]
            cell.border = ref_styles[c]["border"]
            cell.alignment = ref_styles[c]["alignment"]
            cell.number_format = ref_styles[c]["number_format"]

        # Force wrap text on Test Scenario column (C)
        c_cell = ws.cell(row=row_num, column=3)
        c_cell.alignment = Alignment(
            horizontal=ref_styles[3]["alignment"].horizontal,
            vertical=ref_styles[3]["alignment"].vertical,
            wrap_text=True,
        )

        # A: Test Phase — QA for system/negative/edge tests, UAT otherwise
        ws.cell(row=row_num, column=1, value="QA" if tc["is_qa"] else "UAT")

        # B: Test Scenario ID
        ws.cell(row=row_num, column=2, value=tc["scenario_id"])

        # C: Test Scenario description
        ws.cell(row=row_num, column=3, value=tc["scenario_desc"])

        # D: Req. #
        req_num = tc["req_num"]
        try:
            ws.cell(row=row_num, column=4, value=float(req_num))
        except (ValueError, TypeError):
            ws.cell(row=row_num, column=4, value=req_num)

        # E: Test Case ID
        ws.cell(row=row_num, column=5, value=tc["tc_id"])

        # F: Test Sequence (only when applicable)
        if tc.get("sequence"):
            ws.cell(row=row_num, column=6, value=tc["sequence"])

        # G: Test Case Description
        desc = tc.get("description", "")
        if desc:
            ws.cell(row=row_num, column=7, value=desc)

        # H: Test Case Procedure Details — DO NOT FILL IN

        # I: Expected Result (capitalize first letter)
        _er = tc["expected_result"]
        if _er:
            _er = _er[0].upper() + _er[1:]
        ws.cell(row=row_num, column=9, value=_er)

        # J: Testers — leave blank

        # K: Test Data Notes
        if tc["data_notes"]:
            ws.cell(row=row_num, column=11, value=tc["data_notes"])

        # Force wrap text on Test Data Notes column (K)
        k_cell = ws.cell(row=row_num, column=11)
        k_cell.alignment = Alignment(
            horizontal=ref_styles[11]["alignment"].horizontal,
            vertical=ref_styles[11]["alignment"].vertical,
            wrap_text=True,
        )

        # L: Approver — leave blank
        # M: Date of Last Test — leave blank

        # N: Status — default to "Not Run"
        ws.cell(row=row_num, column=14, value="Not Run")

        # O: Comments — leave blank

    # Re-create the data validation dropdown for the Status column (N).
    # Reference the 'field data' sheet which has status values in A2:A6.
    last_data_row = 2 + len(test_cases)
    if last_data_row < 3:
        last_data_row = 3
    status_dv = DataValidation(
        type="list",
        formula1="'field data'!$A$2:$A$7",
        allow_blank=True,
        showDropDown=False,
    )
    status_dv.error = "Please select a valid status."
    status_dv.errorTitle = "Invalid Status"
    status_dv.sqref = f"N3:N{last_data_row}"
    ws.add_data_validation(status_dv)


def _write_traceability_matrix(wb, tc_data: dict):
    """Populate the Tracability Matrix sheet."""
    ws = wb["Tracability Matrix"]

    # A1 now uses a formula to pull project name from Test Scenarios & Cases
    ws["A1"] = "='Test Scenarios & Cases'!A1"

    # Unmerge all existing merged cells to avoid write conflicts
    merged = list(ws.merged_cells.ranges)
    for mc in merged:
        ws.unmerge_cells(str(mc))

    # Clear existing data (rows 4 onward, columns A onward)
    for row in ws.iter_rows(min_row=4, max_row=ws.max_row):
        for cell in row:
            cell.value = None

    traceability = tc_data["traceability"]
    test_cases = tc_data["test_cases"]
    all_tc_ids = [tc["tc_id"] for tc in test_cases]

    # Row 2: Title
    ws["A2"] = "Traceability Matrix"

    # Row 4: "Test Cases" label
    ws["B4"] = "Test Cases"

    # Apply B4 formatting to all columns in row 4 that will hold traceability data
    ref_b4 = ws.cell(row=4, column=2)
    b4_font = copy(ref_b4.font)
    b4_fill = copy(ref_b4.fill)
    b4_border = copy(ref_b4.border)
    b4_alignment = copy(ref_b4.alignment)

    # Apply B4 formatting to B5 as well
    b5 = ws.cell(row=5, column=2)
    b5.font = copy(b4_font)
    b5.fill = copy(b4_fill)
    b5.border = copy(b4_border)
    b5.alignment = copy(b4_alignment)

    # Row 5: Headers
    ws["A5"] = "Requirements"
    ws["C5"] = "# of X's"

    # Determine the last test-case column and the marker column position.
    # Test case IDs start at D (col 4).
    last_tc_col = 4 + len(all_tc_ids) - 1  # last column with a test case id
    marker_col = last_tc_col + 1  # column for the marker text

    # Apply B4 formatting across row 4 for columns D through the last TC column
    for col_num in range(4, last_tc_col + 1):
        cell = ws.cell(row=4, column=col_num)
        cell.font = copy(b4_font)
        cell.fill = copy(b4_fill)
        cell.border = copy(b4_border)
        cell.alignment = copy(b4_alignment)

    # Copy formatting from a reference test-case header cell (column D row 5)
    ref_cell = ws.cell(row=5, column=4)

    # Write test case IDs as column headers (starting at D5) — 4-digit format on matrix
    for col_idx, tc_id in enumerate(all_tc_ids):
        # Convert T-001 to T-0001 for the traceability matrix
        tc_num = int(tc_id.split("-")[1])
        matrix_tc_id = f"T-{tc_num:04d}"
        cell = ws.cell(row=5, column=4 + col_idx, value=matrix_tc_id)
        # Copy font/alignment from reference cell for columns beyond AA (col 27)
        if 4 + col_idx > 27:
            cell.font = copy(ref_cell.font)
            cell.fill = copy(ref_cell.fill)
            cell.border = copy(ref_cell.border)
            cell.alignment = copy(ref_cell.alignment)

    # Place the marker column after the last test case column
    ws.cell(row=5, column=marker_col, value="Insert additional columns before this column.")

    # Get ordered requirement numbers (functional first, NFR last)
    ordered_reqs = []
    for tc in test_cases:
        if tc["req_num"] not in ordered_reqs:
            ordered_reqs.append(tc["req_num"])

    # Also ensure all requirements from traceability are included
    for req_num in traceability:
        if req_num not in ordered_reqs:
            ordered_reqs.append(req_num)

    # Write requirement rows starting at row 6
    for row_offset, req_num in enumerate(ordered_reqs):
        row_num = 6 + row_offset

        # Column B: Requirement number
        try:
            ws.cell(row=row_num, column=2, value=float(req_num))
        except (ValueError, TypeError):
            ws.cell(row=row_num, column=2, value=req_num)

        # Place X's for each test case that covers this requirement
        covered_tc_ids = traceability.get(req_num, [])
        x_count = 0
        for col_idx, tc_id in enumerate(all_tc_ids):
            col_num = 4 + col_idx
            if tc_id in covered_tc_ids:
                cell = ws.cell(row=row_num, column=col_num, value="X")
                x_count += 1
            else:
                cell = ws.cell(row=row_num, column=col_num)
            # Copy formatting for columns beyond AA (col 27)
            if col_num > 27:
                ref_data_cell = ws.cell(row=row_num, column=4)
                cell.font = copy(ref_data_cell.font)
                cell.fill = copy(ref_data_cell.fill)
                cell.border = copy(ref_data_cell.border)
                cell.alignment = copy(ref_data_cell.alignment)

        # Column C: Count of X's (COUNTIF formula matching template)
        last_tc_letter = get_column_letter(last_tc_col)
        ws.cell(row=row_num, column=3,
                value=f'=COUNTIF($D{row_num}:${last_tc_letter}{row_num},"x")')

    # Set all columns to width 7.00
    for col_num in range(1, marker_col + 1):
        ws.column_dimensions[get_column_letter(col_num)].width = 7.0

    # Clear any data in columns past the final traceability column
    for row in ws.iter_rows(min_row=1, max_row=ws.max_row,
                            min_col=marker_col + 1, max_col=ws.max_column):
        for cell in row:
            cell.value = None

    # Delete all rows below the last data row
    last_data_row = 6 + len(ordered_reqs) - 1
    if ws.max_row > last_data_row:
        ws.delete_rows(last_data_row + 1, ws.max_row - last_data_row)

    # Merge & center A5 down through the last data row ("Requirements" label)
    if last_data_row > 5:
        ws.merge_cells(start_row=5, start_column=1, end_row=last_data_row, end_column=1)
    ws["A5"].alignment = Alignment(horizontal="right", vertical="top", text_rotation=90, wrap_text=True)

    # Merge B3 row (matches template layout)
    ws.merge_cells("B3:K3")

    # Merge B4 through last TC column ("Test Cases" label) and align left
    ws.merge_cells(f"B4:{get_column_letter(last_tc_col)}4")
    ws["B4"].alignment = Alignment(horizontal="left", vertical="center")

    # Merge A2:D2 ("Traceability Matrix" label) and align left
    ws.merge_cells("A2:D2")
    ws["A2"].alignment = Alignment(horizontal="left", vertical="center")


def _restore_defect_dropdowns(wb):
    """Re-create data validation dropdowns on the Test Defects sheet.

    openpyxl strips extended DVs on load, so we re-add them here.
    field data columns: C = defect status (C2:C6), D = priority (D2:D4).
    Test Defects columns: H = Status, J = Priority.
    """
    if "Test Defects" not in wb.sheetnames:
        return
    ws = wb["Test Defects"]

    # Status dropdown (column H, rows 2 onward)
    status_dv = DataValidation(
        type="list",
        formula1="'field data'!$C$2:$C$8",
        allow_blank=True,
        showDropDown=False,
    )
    status_dv.sqref = "H2:H1048576"
    ws.add_data_validation(status_dv)

    # Priority dropdown (column J, rows 2 onward)
    priority_dv = DataValidation(
        type="list",
        formula1="'field data'!$D$2:$D$4",
        allow_blank=True,
        showDropDown=False,
    )
    priority_dv.sqref = "J2:J1048576"
    ws.add_data_validation(priority_dv)


def _fix_defect_stats(wb):
    """No-op — template now has proper COUNTIF formulas."""
    pass


# ---------------------------------------------------------------------------
# 6. Main
# ---------------------------------------------------------------------------

def main():
    if len(sys.argv) < 4:
        print("Usage: python generate_test_cases.py <requirements_file> <template_file> <output_file>")
        print()
        print("Arguments:")
        print("  requirements_file  Path to the requirements Excel (.xlsx)")
        print("  template_file      Path to the Testing Template Excel (.xlsx)")
        print("  output_file        Path for the output populated Excel (.xlsx)")
        sys.exit(1)

    req_path = sys.argv[1]
    template_path = sys.argv[2]
    output_path = sys.argv[3]

    if not os.path.exists(req_path):
        print(f"ERROR: Requirements file not found: {req_path}")
        sys.exit(1)
    if not os.path.exists(template_path):
        print(f"ERROR: Template file not found: {template_path}")
        sys.exit(1)

    print(f"Reading requirements from: {req_path}")
    req_data = read_requirements(req_path)
    print(f"  Project: {req_data['project_name']}")
    print(f"  Requirements found: {len(req_data['requirements'])}")

    print("Generating test cases...")
    tc_data = generate_test_cases(req_data)
    print(f"  Scenarios: {len(tc_data['scenarios'])}")
    print(f"  Test cases: {len(tc_data['test_cases'])}")
    print(f"  Requirements covered: {len(tc_data['traceability'])}")

    print(f"Writing to template: {template_path}")
    print(f"Output file: {output_path}")
    write_testing_template(template_path, output_path, tc_data)

    # Print summary
    print()
    print("=" * 60)
    print("SUMMARY")
    print("=" * 60)
    print(f"Project:              {tc_data['project_name']}")
    print(f"Test Scenarios:       {len(tc_data['scenarios'])}")
    print(f"Test Cases:           {len(tc_data['test_cases'])}")
    print(f"Requirements Covered: {len(tc_data['traceability'])}")
    print(f"Output File:          {output_path}")
    print()

    # Print scenario breakdown
    for s in tc_data["scenarios"]:
        case_count = sum(1 for tc in tc_data["test_cases"] if tc["scenario_id"] == s["id"] or
                        (tc["scenario_id"] == "QA" and any(
                            tc2["scenario_id"] == s["id"] and tc2["req_num"] == tc["req_num"]
                            for tc2 in tc_data["test_cases"]
                        )))
        print(f"  {s['id']}: {s['description']}")

    # Print traceability check
    print()
    print("Traceability Check:")
    all_covered = True
    for req_num, tc_ids in tc_data["traceability"].items():
        status = "OK" if tc_ids else "MISSING"
        if not tc_ids:
            all_covered = False
        print(f"  {req_num}: {len(tc_ids)} test case(s) [{status}]")

    if all_covered:
        print("\n  All requirements have at least one test case.")
    else:
        print("\n  WARNING: Some requirements have no test cases!")


if __name__ == "__main__":
    main()
