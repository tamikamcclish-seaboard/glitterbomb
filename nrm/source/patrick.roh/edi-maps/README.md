# EDI Map Comparison Workspace

This workspace is set up to normalize trade partner correlation documents into a consistent format and generate side-by-side comparisons by EDI transaction set.

## Goal

Use this repo to answer questions like:

- Which trade partners have an 875 map?
- How do partner-specific field rules differ for 875?
- Which mappings are active, inbound, or on a specific version?

## Workspace Layout

- `data/trade_partners/`: One JSON file per trade partner
- `scripts/build_trade_partner_matrix.py`: Compiles comparison outputs
- `output/`: Generated CSV and Markdown comparison files

## Input Format

Each trade partner should have a JSON file in `data/trade_partners/`.

Start from `data/trade_partners/example-partner.json` and replace the sample values with details from the partner's correlation document.

Recommended conventions:

- One file per trade partner
- One `mappings` entry per transaction set and direction
- Use the `fields` object for the field-level rules you want to compare side by side
- Keep field names consistent across partners when possible so the comparison is useful

Example fields you may want to capture:

- `BEG03 Purchase Order Number`
- `N1 ST Ship To Name`
- `PO102 Quantity Ordered`
- `PID05 Description`
- Any custom qualifiers, required/optional usage notes, and formatting rules

## Build The Comparison

Run the build script and choose either `Dailys` or `Seaboard` when prompted. If the script is started from a non-interactive VS Code session, it falls back to a small GUI picker. It then looks at the folder names under that working directory and prompts you for which maps to compare.

Build interactively:

```powershell
python scripts/build_trade_partner_matrix.py
```

Preselect one map folder after choosing the working directory:

```powershell
python scripts/build_trade_partner_matrix.py 875
```

## Import From A Correlation Workbook

If you download a correlation workbook locally, you can import the first worksheet whose name starts with `Target` directly into the normalized JSON format.

Example:

```powershell
python scripts/import_correlation_workbook.py SBFDSi87551AFFILd_Spec_v3.0.xlsx "Affiliated Foods - Daily's"
```

This creates a file in `data/trade_partners/` using:

- Workbook metadata from the target sheet
- Rows that contain mapping instructions or comments
- A note if the workbook's internal trading partner name does not match the name you supplied

## Output Files

For each transaction set, the script generates output files under the selected working directory's `output/` folder:

- `<working-directory>/output/<transaction_set>_summary.csv`: One row per partner mapping
- `<working-directory>/output/<transaction_set>_comparison.csv`: Side-by-side field comparison
- `<working-directory>/output/<transaction_set>_comparison.md`: Readable Markdown view of the same comparison

For example, running `python scripts/build_trade_partner_matrix.py 875` will generate:

- `Dailys/output/875_summary.csv` or `Seaboard/output/875_summary.csv`
- `Dailys/output/875_comparison.csv` or `Seaboard/output/875_comparison.csv`
- `Dailys/output/875_comparison.md` or `Seaboard/output/875_comparison.md`

## Recommended Next Step

Export or open each correlation document, capture the relevant mapping rules into partner JSON files, and rerun the script as you add more partners.

If you want, this workflow can be extended next to:

- Parse spreadsheets directly
- Add segment-level or loop-level comparison views
- Track source document version dates
- Flag missing required fields across partners
