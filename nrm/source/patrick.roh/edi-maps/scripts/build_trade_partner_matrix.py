from __future__ import annotations

import csv
import json
import os
import sys
from collections import defaultdict
from concurrent.futures import ProcessPoolExecutor, as_completed
from pathlib import Path

try:
    from import_correlation_workbook import build_payload
except ModuleNotFoundError:
    from scripts.import_correlation_workbook import build_payload


ROOT = Path(__file__).resolve().parents[1]
LEGACY_DATA_DIR = ROOT / "data" / "trade_partners"
WORKING_DIRECTORIES = ("Dailys", "Seaboard")

SUMMARY_COLUMNS = [
    "trade_partner",
    "transaction_set",
    "functional_name",
    "version",
    "direction",
    "map_name",
    "status",
    "document_source",
    "notes",
]


def load_trade_partner_name_overrides() -> dict[str, str]:
    overrides: dict[str, str] = {}
    if not LEGACY_DATA_DIR.exists():
        return overrides

    for path in sorted(LEGACY_DATA_DIR.glob("*.json")):
        with path.open("r", encoding="utf-8") as handle:
            payload = json.load(handle)

        document_source = stringify(payload.get("document_source"))
        trade_partner = stringify(payload.get("trade_partner"))
        if document_source and trade_partner:
            overrides[document_source.lower()] = trade_partner

    return overrides


def build_workbook_record(path: Path, trade_partner_name: str | None) -> dict:
    payload = build_payload(path, trade_partner_name)
    payload["__source_file"] = path.name
    return payload


def load_workbook_records(workbook_paths: list[Path]) -> list[dict]:
    if not workbook_paths:
        return []

    trade_partner_name_overrides = load_trade_partner_name_overrides()
    total = len(workbook_paths)
    sorted_paths = sorted(workbook_paths)

    if total == 1:
        path = sorted_paths[0]
        print(f"Loading workbook 1/1: {path.name}", flush=True)
        trade_partner_name = trade_partner_name_overrides.get(path.name.lower())
        return [build_workbook_record(path, trade_partner_name)]

    max_workers = min(total, 6, max(1, (os.cpu_count() or 2) - 1))
    print(f"Loading {total} workbooks using {max_workers} worker(s)...", flush=True)

    records_by_name: dict[str, dict] = {}
    completed = 0
    with ProcessPoolExecutor(max_workers=max_workers) as executor:
        future_to_path = {
            executor.submit(
                build_workbook_record,
                path,
                trade_partner_name_overrides.get(path.name.lower()),
            ): path
            for path in sorted_paths
        }

        for future in as_completed(future_to_path):
            path = future_to_path[future]
            payload = future.result()
            records_by_name[path.name] = payload
            completed += 1
            print(f"Loaded workbook {completed}/{total}: {path.name}", flush=True)

    return [records_by_name[path.name] for path in sorted_paths]


def normalize_mapping(record: dict, mapping: dict) -> dict:
    fields = mapping.get("fields", {})
    normalized_fields = {str(key).strip(): stringify(value) for key, value in fields.items()}

    return {
        "trade_partner": stringify(record.get("trade_partner")),
        "document_source": stringify(record.get("document_source")),
        "transaction_set": stringify(mapping.get("transaction_set")),
        "functional_name": stringify(mapping.get("functional_name")),
        "version": stringify(mapping.get("version")),
        "direction": stringify(mapping.get("direction")),
        "map_name": stringify(mapping.get("map_name")),
        "status": stringify(mapping.get("status")),
        "notes": stringify(mapping.get("notes")),
        "fields": normalized_fields,
        "source_file": stringify(record.get("__source_file")),
    }


def stringify(value: object) -> str:
    if value is None:
        return ""
    if isinstance(value, list):
        return "; ".join(stringify(item) for item in value)
    return str(value).strip()


def collect_mappings(records: list[dict]) -> list[dict]:
    mappings: list[dict] = []
    for record in records:
        for mapping in record.get("mappings", []):
            mappings.append(normalize_mapping(record, mapping))
    return mappings


def ensure_output_dir(output_dir: Path) -> None:
    output_dir.mkdir(parents=True, exist_ok=True)


def build_summary(transaction_set: str, mappings: list[dict], output_dir: Path) -> Path:
    summary_path = output_dir / f"{transaction_set}_summary.csv"
    with summary_path.open("w", newline="", encoding="utf-8") as handle:
        writer = csv.DictWriter(handle, fieldnames=SUMMARY_COLUMNS)
        writer.writeheader()
        for mapping in sorted(mappings, key=lambda item: item["trade_partner"]):
            writer.writerow({column: mapping.get(column, "") for column in SUMMARY_COLUMNS})
    return summary_path


def build_matrix(transaction_set: str, mappings: list[dict], output_dir: Path) -> tuple[Path, Path]:
    trade_partners = sorted({mapping["trade_partner"] for mapping in mappings})
    all_fields = sorted({field for mapping in mappings for field in mapping["fields"].keys()})

    matrix_path = output_dir / f"{transaction_set}_comparison.csv"
    markdown_path = output_dir / f"{transaction_set}_comparison.md"

    mapping_index: dict[str, dict[str, str]] = {
        mapping["trade_partner"]: mapping["fields"] for mapping in mappings
    }

    with matrix_path.open("w", newline="", encoding="utf-8") as handle:
        writer = csv.writer(handle)
        writer.writerow(["field", *trade_partners])
        for field_name in all_fields:
            row = [field_name]
            for trade_partner in trade_partners:
                row.append(mapping_index.get(trade_partner, {}).get(field_name, ""))
            writer.writerow(row)

    with markdown_path.open("w", encoding="utf-8") as handle:
        handle.write(f"# {transaction_set} Trade Partner Comparison\n\n")
        handle.write(f"Compiled {len(mappings)} mapping(s).\n\n")
        handle.write("## Mapping Summary\n\n")
        for mapping in sorted(mappings, key=lambda item: item["trade_partner"]):
            handle.write(f"- **{mapping['trade_partner']}**: {mapping['map_name'] or 'Unnamed map'}")
            details = [
                mapping["functional_name"],
                mapping["version"],
                mapping["direction"],
                mapping["status"],
            ]
            details = [detail for detail in details if detail]
            if details:
                handle.write(f" ({', '.join(details)})")
            if mapping["notes"]:
                handle.write(f" - {mapping['notes']}")
            handle.write("\n")

        handle.write("\n## Side-by-Side Fields\n\n")
        header = ["Field", *trade_partners]
        handle.write("| " + " | ".join(header) + " |\n")
        handle.write("| " + " | ".join(["---"] * len(header)) + " |\n")
        for field_name in all_fields:
            row = [field_name]
            for trade_partner in trade_partners:
                value = mapping_index.get(trade_partner, {}).get(field_name, "")
                row.append(value.replace("|", "\\|"))
            handle.write("| " + " | ".join(row) + " |\n")

    return matrix_path, markdown_path


def group_by_transaction_set(mappings: list[dict]) -> dict[str, list[dict]]:
    grouped: dict[str, list[dict]] = defaultdict(list)
    for mapping in mappings:
        transaction_set = mapping["transaction_set"]
        if transaction_set:
            grouped[transaction_set].append(mapping)
    return dict(grouped)


def can_prompt_in_console() -> bool:
    return bool(sys.stdin and sys.stdin.isatty())


def prompt_with_gui(prompt: str, options: list[str], allow_multiple: bool) -> list[str]:
    try:
        import tkinter as tk
        from tkinter import messagebox
    except ImportError as error:
        raise RuntimeError(
            "Interactive input is not available in this session, and Tkinter is not installed for GUI prompts."
        ) from error

    selection: list[str] = []

    root = tk.Tk()
    root.title("EDI Map Comparison")
    root.resizable(False, False)

    frame = tk.Frame(root, padx=16, pady=16)
    frame.pack(fill="both", expand=True)

    prompt_label = tk.Label(frame, text=prompt, anchor="w", justify="left")
    prompt_label.pack(fill="x", pady=(0, 12))

    if allow_multiple:
        variables = {option: tk.BooleanVar(value=False) for option in options}
        for option in options:
            checkbox = tk.Checkbutton(frame, text=option, variable=variables[option], anchor="w")
            checkbox.pack(fill="x", anchor="w")

        def confirm() -> None:
            selected = [option for option, variable in variables.items() if variable.get()]
            if not selected:
                messagebox.showerror("Selection required", "Select at least one option.")
                return
            selection.extend(selected)
            root.destroy()

    else:
        selected_value = tk.StringVar(value=options[0] if options else "")
        for option in options:
            radio = tk.Radiobutton(frame, text=option, value=option, variable=selected_value, anchor="w")
            radio.pack(fill="x", anchor="w")

        def confirm() -> None:
            selected = selected_value.get().strip()
            if not selected:
                messagebox.showerror("Selection required", "Select an option.")
                return
            selection.append(selected)
            root.destroy()

    def cancel() -> None:
        root.destroy()

    button_frame = tk.Frame(frame, pady=12)
    button_frame.pack(fill="x")

    cancel_button = tk.Button(button_frame, text="Cancel", width=12, command=cancel)
    cancel_button.pack(side="right")

    ok_button = tk.Button(button_frame, text="OK", width=12, command=confirm)
    ok_button.pack(side="right", padx=(0, 8))

    root.protocol("WM_DELETE_WINDOW", cancel)
    root.mainloop()

    if not selection:
        raise RuntimeError("Selection cancelled.")

    return selection


def prompt_for_single_choice(prompt: str, options: list[str]) -> str:
    if not can_prompt_in_console():
        return prompt_with_gui(prompt, options, allow_multiple=False)[0]

    option_index = {str(index): value for index, value in enumerate(options, start=1)}
    option_lookup = {value.lower(): value for value in options}

    while True:
        print(prompt)
        for index, value in option_index.items():
            print(f"  {index}. {value}")

        response = input("Select an option: ").strip()
        if response in option_index:
            return option_index[response]

        selected = option_lookup.get(response.lower())
        if selected:
            return selected

        print("Invalid selection. Enter the number or name shown above.\n")


def prompt_for_multiple_choices(prompt: str, options: list[str]) -> list[str]:
    if not can_prompt_in_console():
        return prompt_with_gui(prompt, options, allow_multiple=True)

    option_index = {str(index): value for index, value in enumerate(options, start=1)}
    option_lookup = {value.lower(): value for value in options}

    while True:
        print(prompt)
        for index, value in option_index.items():
            print(f"  {index}. {value}")

        response = input("Select one or more options (comma-separated, or 'all'): ").strip()
        if not response:
            print("Select at least one option.\n")
            continue

        if response.lower() == "all":
            return options

        selected: list[str] = []
        seen = set()
        valid = True

        for token in (item.strip() for item in response.split(",")):
            if not token:
                continue

            value = option_index.get(token)
            if value is None:
                value = option_lookup.get(token.lower())

            if value is None:
                valid = False
                break

            if value not in seen:
                seen.add(value)
                selected.append(value)

        if valid and selected:
            return selected

        print("Invalid selection. Use the numbers or names shown above.\n")


def select_working_directory() -> Path:
    available_directories = [ROOT / name for name in WORKING_DIRECTORIES if (ROOT / name).is_dir()]
    if not available_directories:
        raise FileNotFoundError("No Dailys or Seaboard directories were found in the workspace root.")

    if len(available_directories) == 1:
        selected = available_directories[0]
        print(f"Using {selected.name}.")
        return selected

    selected_name = prompt_for_single_choice(
        "Which maps do you need to compare?",
        [path.name for path in available_directories],
    )
    return ROOT / selected_name


def list_map_directories(working_directory: Path) -> list[Path]:
    map_directories: list[Path] = []
    for path in sorted(working_directory.iterdir()):
        if not path.is_dir():
            continue
        if any(path.glob("*.xlsx")):
            map_directories.append(path)
    return map_directories


def resolve_requested_map_directories(
    working_directory: Path,
    requested_transaction_sets: set[str],
) -> list[Path]:
    available_map_directories = list_map_directories(working_directory)
    available_lookup = {path.name.lower(): path for path in available_map_directories}
    selected_directories: list[Path] = []

    for transaction_set in requested_transaction_sets:
        match = available_lookup.get(transaction_set.lower())
        if match is not None:
            selected_directories.append(match)

    return selected_directories


def collect_workbook_paths(map_directories: list[Path]) -> list[Path]:
    workbook_paths: list[Path] = []
    for map_directory in map_directories:
        workbook_paths.extend(sorted(map_directory.glob("*.xlsx")))
    return workbook_paths


def main() -> int:
    try:
        working_directory = select_working_directory()
    except (FileNotFoundError, RuntimeError) as error:
        print(error)
        return 1

    requested_transaction_sets = {item.strip() for item in sys.argv[1:] if item.strip()}
    available_map_directories = list_map_directories(working_directory)
    if not available_map_directories:
        print(f"No map folders were found in {working_directory.name}.")
        return 1

    if requested_transaction_sets:
        selected_map_directories = resolve_requested_map_directories(
            working_directory,
            requested_transaction_sets,
        )
    else:
        try:
            selected_map_names = prompt_for_multiple_choices(
                f"Which maps would you like to compare from {working_directory.name}?",
                [path.name for path in available_map_directories],
            )
        except RuntimeError as error:
            print(error)
            return 1
        selected_map_directories = [working_directory / name for name in selected_map_names]

    if not selected_map_directories:
        print("No matching map folders were selected.")
        return 1

    workbook_paths = collect_workbook_paths(selected_map_directories)
    if not workbook_paths:
        print("No workbook files were found in the selected map folders.")
        return 1

    output_dir = working_directory / "output"
    ensure_output_dir(output_dir)

    records = load_workbook_records(workbook_paths)
    mappings = collect_mappings(records)

    if not mappings:
        print("No trade partner mappings were found in the selected workbook files.")
        return 1

    grouped = group_by_transaction_set(mappings)
    if requested_transaction_sets:
        grouped = {
            transaction_set: grouped[transaction_set]
            for transaction_set in requested_transaction_sets
            if transaction_set in grouped
        }

    if not grouped:
        print("No matching transaction sets were found.")
        return 1

    for transaction_set, transaction_mappings in sorted(grouped.items()):
        summary_path = build_summary(transaction_set, transaction_mappings, output_dir)
        matrix_path, markdown_path = build_matrix(transaction_set, transaction_mappings, output_dir)
        print(f"Built {transaction_set}: {summary_path.name}, {matrix_path.name}, {markdown_path.name}")

    return 0


if __name__ == "__main__":
    raise SystemExit(main())