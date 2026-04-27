from __future__ import annotations

import json
import sys
import zipfile
from pathlib import Path
from xml.etree import ElementTree as ET


NS_MAIN = "http://schemas.openxmlformats.org/spreadsheetml/2006/main"
NS_REL = "http://schemas.openxmlformats.org/officeDocument/2006/relationships"
NS_PKG = "http://schemas.openxmlformats.org/package/2006/relationships"


def col_to_index(ref: str) -> int:
    letters = ""
    for char in ref:
        if char.isalpha():
            letters += char
        else:
            break
    value = 0
    for char in letters:
        value = (value * 26) + (ord(char.upper()) - 64)
    return value - 1


def load_shared_strings(archive: zipfile.ZipFile) -> list[str]:
    try:
        root = ET.fromstring(archive.read("xl/sharedStrings.xml"))
    except KeyError:
        return []

    values: list[str] = []
    for si in root.findall(f"{{{NS_MAIN}}}si"):
        parts = []
        for text_node in si.iterfind(f".//{{{NS_MAIN}}}t"):
            parts.append(text_node.text or "")
        values.append("".join(parts))
    return values


def workbook_sheet_map(archive: zipfile.ZipFile) -> dict[str, str]:
    workbook_root = ET.fromstring(archive.read("xl/workbook.xml"))
    rel_root = ET.fromstring(archive.read("xl/_rels/workbook.xml.rels"))

    rel_map = {
        rel.attrib["Id"]: rel.attrib["Target"]
        for rel in rel_root.findall(f"{{{NS_PKG}}}Relationship")
    }

    mapping: dict[str, str] = {}
    sheets = workbook_root.find(f"{{{NS_MAIN}}}sheets")
    if sheets is None:
        return mapping

    for sheet in sheets.findall(f"{{{NS_MAIN}}}sheet"):
        name = sheet.attrib["name"]
        rel_id = sheet.attrib[f"{{{NS_REL}}}id"]
        target = rel_map[rel_id]
        if not target.startswith("xl/"):
            target = f"xl/{target}"
        mapping[name] = target
    return mapping


def cell_value(cell: ET.Element, shared_strings: list[str]) -> str:
    cell_type = cell.attrib.get("t")
    if cell_type == "inlineStr":
        node = cell.find(f"{{{NS_MAIN}}}is")
        if node is None:
            return ""
        return "".join(text.text or "" for text in node.iterfind(f".//{{{NS_MAIN}}}t"))

    value_node = cell.find(f"{{{NS_MAIN}}}v")
    if value_node is None or value_node.text is None:
        return ""

    raw = value_node.text
    if cell_type == "s":
        return shared_strings[int(raw)]
    return raw


def load_sheet_rows(archive: zipfile.ZipFile, sheet_path: str, shared_strings: list[str]) -> list[list[str]]:
    root = ET.fromstring(archive.read(sheet_path))
    sheet_data = root.find(f"{{{NS_MAIN}}}sheetData")
    if sheet_data is None:
        return []

    rows: list[list[str]] = []
    for row in sheet_data.findall(f"{{{NS_MAIN}}}row"):
        current: list[str] = []
        for cell in row.findall(f"{{{NS_MAIN}}}c"):
            index = col_to_index(cell.attrib.get("r", "A1"))
            while len(current) <= index:
                current.append("")
            current[index] = cell_value(cell, shared_strings)
        rows.append(current)
    return rows


def main() -> int:
    if len(sys.argv) < 2:
        print("Usage: extract_hours_report.py <xlsx-path>")
        return 1

    workbook_path = Path(sys.argv[1])
    with zipfile.ZipFile(workbook_path) as archive:
        shared_strings = load_shared_strings(archive)
        sheet_map = workbook_sheet_map(archive)
        output = {
            name: load_sheet_rows(archive, path, shared_strings)
            for name, path in sheet_map.items()
            if name in {"Actuals_WeekA", "HTC_WeekA", "HTC_WeekB"}
        }

    print(json.dumps(output))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())