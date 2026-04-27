from __future__ import annotations

import json
import re
import sys
from pathlib import Path

from openpyxl import load_workbook


ROOT = Path(__file__).resolve().parents[1]
DATA_DIR = ROOT / "data" / "trade_partners"


def stringify(value: object) -> str:
    if value is None:
        return ""
    return str(value).strip()


def sheet_value(sheet, row: int, column: int) -> str:
    return stringify(sheet.cell(row=row, column=column).value)


def clean_field_key(xpath: str) -> str:
    if not xpath:
        return ""
    return xpath.replace("/LoadSalesOrder/", "")


def compact_text(*parts: str) -> str:
    items = []
    for part in parts:
        part = stringify(part)
        if part:
            items.append(re.sub(r"\s+", " ", part))
    return " | ".join(items)


def find_target_sheet_name(workbook) -> str:
    for sheet_name in workbook.sheetnames:
        if sheet_name.lower().startswith("target"):
            return sheet_name
    raise ValueError("No worksheet starting with 'Target' was found.")


def extract_metadata(sheet) -> dict[str, str]:
    return {
        "creation_date": sheet_value(sheet, 2, 2).replace("Creation Date :", "").strip(),
        "client_name": sheet_value(sheet, 3, 3),
        "sheet_trade_partner_name": sheet_value(sheet, 4, 3),
        "transaction_set": sheet_value(sheet, 5, 3),
        "direction": sheet_value(sheet, 6, 3).lower(),
        "version": sheet_value(sheet, 7, 3),
        "target_interface": sheet_value(sheet, 9, 2),
    }


def extract_general_notes(sheet) -> list[str]:
    notes: list[str] = []
    for row in range(10, 45):
        level = sheet_value(sheet, row, 1)
        left = sheet_value(sheet, row, 2)
        right = sheet_value(sheet, row, 4)
        comment = sheet_value(sheet, row, 5)
        if level:
            continue
        if left == "Comment:" or left == "General Notes:":
            continue
        text = compact_text(left, right, comment)
        if text:
            notes.append(text)
    deduped: list[str] = []
    seen = set()
    for note in notes:
        if note not in seen:
            seen.add(note)
            deduped.append(note)
    return deduped


SAME_MAPPING_PHRASES = {"same mapping", "same as base", "same"}


def extract_fields(sheet) -> dict[str, str]:
    fields: dict[str, str] = {}
    for row in sheet.iter_rows(min_row=14, max_col=14, values_only=True):
        xpath = stringify(row[2] if len(row) > 2 else None)
        base_instruction = stringify(row[10] if len(row) > 10 else None)
        base_comments = stringify(row[11] if len(row) > 11 else None)
        clone_instruction = stringify(row[12] if len(row) > 12 else None)
        clone_comments = stringify(row[13] if len(row) > 13 else None)

        if not xpath:
            continue

        # Resolve clone: inherit base when clone says "Same Mapping"
        if clone_instruction.lower().strip().rstrip(".") in SAME_MAPPING_PHRASES:
            resolved_instruction = base_instruction
        elif clone_instruction:
            resolved_instruction = clone_instruction
        else:
            resolved_instruction = base_instruction

        # Clone comments fall back to base comments if absent
        resolved_comments = clone_comments if clone_comments else base_comments

        if not (resolved_instruction or resolved_comments):
            continue

        key = clean_field_key(xpath)
        if not key:
            continue

        value = compact_text(resolved_instruction, resolved_comments)
        fields[key] = value
    return fields


def slugify(value: str) -> str:
    slug = re.sub(r"[^a-z0-9]+", "-", value.lower()).strip("-")
    return slug or "trade-partner"


def derive_trade_partner_name(metadata: dict[str, str], workbook_path: Path) -> str:
    return (
        metadata.get("sheet_trade_partner_name")
        or metadata.get("client_name")
        or workbook_path.stem
    )


def build_payload(workbook_path: Path, trade_partner_name: str | None = None) -> dict:
    workbook = load_workbook(workbook_path, read_only=True, data_only=True)
    sheet_name = find_target_sheet_name(workbook)
    sheet = workbook[sheet_name]
    metadata = extract_metadata(sheet)
    fields = extract_fields(sheet)
    general_notes = extract_general_notes(sheet)
    resolved_trade_partner_name = (trade_partner_name or "").strip() or derive_trade_partner_name(
        metadata,
        workbook_path,
    )

    note_lines = []
    if (
        trade_partner_name
        and metadata["sheet_trade_partner_name"]
        and metadata["sheet_trade_partner_name"] != resolved_trade_partner_name
    ):
        note_lines.append(
            f"Workbook metadata lists trading partner as '{metadata['sheet_trade_partner_name']}'."
        )
    if metadata["creation_date"]:
        note_lines.append(f"Workbook creation date: {metadata['creation_date']}.")
    if metadata["target_interface"]:
        note_lines.append(f"Target interface: {metadata['target_interface']}.")

    workbook.close()

    return {
        "trade_partner": resolved_trade_partner_name,
        "document_source": workbook_path.name,
        "mappings": [
            {
                "transaction_set": metadata["transaction_set"],
                "functional_name": "Grocery Products Purchase Order",
                "version": metadata["version"],
                "direction": metadata["direction"],
                "map_name": workbook_path.stem,
                "status": "active",
                "notes": " ".join(note_lines).strip(),
                "fields": fields,
            }
        ],
    }


def main() -> int:
    if len(sys.argv) < 3:
        print("Usage: python scripts/import_correlation_workbook.py <xlsx-path> <trade-partner-name>")
        return 1

    workbook_path = Path(sys.argv[1])
    if not workbook_path.is_absolute():
        workbook_path = (ROOT / workbook_path).resolve()
    if not workbook_path.exists():
        print(f"Workbook not found: {workbook_path}")
        return 1

    trade_partner_name = " ".join(sys.argv[2:]).strip()
    payload = build_payload(workbook_path, trade_partner_name)

    DATA_DIR.mkdir(parents=True, exist_ok=True)
    output_path = DATA_DIR / f"{slugify(trade_partner_name)}.json"
    with output_path.open("w", encoding="utf-8") as handle:
        json.dump(payload, handle, indent=2)
        handle.write("\n")

    print(f"Wrote {output_path}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())