"""
Meridian Web Application — Streamlit UI
Scan, index, and search through PDF files with full-text search and page preview.
"""

import io
import json
import logging
import os
import re
import subprocess
import sys
import time
from datetime import datetime

import streamlit as st

# Add project root to path for module imports
sys.path.insert(0, os.path.dirname(__file__))

from db import init_db, get_index_stats, rebuild_fts, DB_PATH, get_file_metadata, clear_index, get_connection, delete_pages
from extractor import index_folder, list_pdfs
from search import search
from preview import render_page, get_page_count
from ocr import is_tesseract_available

# ─── Logging Configuration ──────────────────────────────────────────────────
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
    handlers=[
        logging.FileHandler(os.path.join(os.path.dirname(__file__), "meridian.log")),
        logging.StreamHandler(),
    ],
)
logger = logging.getLogger(__name__)

# ─── Config Persistence ──────────────────────────────────────────────────────
_CONFIG_PATH = os.path.join(os.path.dirname(__file__), ".app_config.json")

def _load_config() -> dict:
    if os.path.isfile(_CONFIG_PATH):
        try:
            with open(_CONFIG_PATH, "r") as f:
                return json.load(f)
        except Exception:
            return {}
    return {}

def _save_config(data: dict) -> None:
    try:
        with open(_CONFIG_PATH, "w") as f:
            json.dump(data, f, indent=2)
    except Exception:
        pass

_app_config = _load_config()


def _extract_contract_year(filename: str) -> str:
    """Extract contract year from filename. E.g., PL19-003 → 2019."""
    # Pattern 1: Letter prefix + 2-digit year + separator (PL19-003, WO24_001)
    m = re.search(r'[A-Za-z]+(\d{2})\s*[-_]', filename)
    if m:
        yr = int(m.group(1))
        return str(2000 + yr) if yr < 50 else str(1900 + yr)
    # Pattern 2: Explicit 4-digit year anywhere in filename
    m = re.search(r'((?:19|20)\d{2})', filename)
    if m:
        return m.group(1)
    return ""


# ─── Page Config ────────────────────────────────────────────────────────────
st.set_page_config(
    page_title="Meridian",
    page_icon="🧭",
    layout="wide",
    initial_sidebar_state="expanded",
)

# ─── Dark Mode State (must be initialized before CSS injection) ─────────────
if "dark_mode" not in st.session_state:
    st.session_state.dark_mode = False

# ─── Custom CSS ─────────────────────────────────────────────────────────────
st.markdown("""
<style>
    /* ── Wider, resizable sidebar ── */
    section[data-testid="stSidebar"] {
        min-width: 370px;
        max-width: 600px;
        width: 370px;
        resize: horizontal;
        overflow: auto;
    }
    section[data-testid="stSidebar"] > div:first-child {
        width: 100%;
    }

    /* ── Sidebar collapse / expand fix ── */
    /* Keep the collapse arrow pinned to the sidebar edge */
    [data-testid="stSidebar"][aria-expanded="false"] {
        min-width: 0px !important;
        width: 0px !important;
        max-width: 0px !important;
        overflow: hidden;
    }
    [data-testid="stSidebar"][aria-expanded="false"] ~ section[data-testid="stMain"],
    [data-testid="stSidebar"][aria-expanded="false"] ~ [data-testid="stMain"] {
        width: 100% !important;
        margin-left: 0 !important;
    }
    /* Move the collapse button with the sidebar */
    button[data-testid="stSidebarCollapseButton"] {
        transition: left 0.3s ease;
    }
    /* When sidebar is collapsed, push the expand button to the left edge */
    [data-testid="stSidebar"][aria-expanded="false"] button[data-testid="stSidebarCollapseButton"],
    button[data-testid="stSidebarNavCollapseButton"] {
        left: 0.5rem !important;
    }
    /* Main area should always fill available width */
    [data-testid="stMain"] {
        transition: width 0.3s ease, margin-left 0.3s ease;
    }

    /* ── Theme toggle pinned top-right ── */
    div[data-testid="stMainBlockContainer"] > div:first-child {
        /* host for the toggle row */
    }
    .theme-toggle-row {
        position: fixed;
        top: 10px;
        right: 70px;
        z-index: 999999;
    }

    mark {
        background-color: #FFEE58;
        padding: 1px 3px;
        border-radius: 3px;
        font-weight: 600;
    }
    /* Recent-search pill buttons */
    button[id^="hist_pill_"] > div,
    [data-testid="stBaseButton-secondary"][id*="hist_pill_"] > div {
        font-size: 0.78em !important;
        padding: 1px 6px !important;
    }
    .match-snippet {
        font-family: 'Segoe UI', sans-serif;
        font-size: 0.92em;
        line-height: 1.6;
        padding: 10px 14px;
        background-color: #f8f9fa;
        border-left: 3px solid #4285f4;
        border-radius: 4px;
        margin: 6px 0;
    }
    .file-header {
        font-size: 1.1em;
        font-weight: 600;
        color: #1a73e8;
    }
    .stats-card {
        background: #f0f2f6;
        padding: 12px 16px;
        border-radius: 8px;
        text-align: center;
    }
    .stats-number {
        font-size: 1.8em;
        font-weight: 700;
        color: #1a73e8;
    }
    .stats-label {
        font-size: 0.85em;
        color: #666;
    }

    /* ── Compact / low-profile top spacing ── */
    /* Hide the default Streamlit toolbar header bar */
    header[data-testid="stHeader"] {
        height: 2.2rem !important;
        min-height: 2.2rem !important;
    }
    /* Reduce main content top padding */
    [data-testid="stMainBlockContainer"],
    .block-container {
        padding-top: 1.5rem !important;
    }
    /* Reduce sidebar inner top padding */
    section[data-testid="stSidebar"] > div:first-child {
        padding-top: 1.2rem !important;
    }
    /* Tighten h1 (titles) margin */
    [data-testid="stSidebar"] h1 {
        margin-top: 0 !important;
        padding-top: 0 !important;
        font-size: 1.5em !important;
    }
    /* Tighten main header */
    [data-testid="stMain"] h2 {
        margin-top: 0 !important;
        padding-top: 0 !important;
    }
    /* Reduce gap between stacked elements */
    [data-testid="stVerticalBlock"] > [data-testid="stVerticalBlockBorderWrapper"] {
        gap: 0.4rem;
    }
</style>
""", unsafe_allow_html=True)


# ─── Dark Mode Theme ───────────────────────────────────────────────────────
if st.session_state.get("dark_mode", False):
    st.markdown("""
    <style>
        /* Dark mode overrides */
        .stApp, [data-testid="stAppViewContainer"] {
            background-color: #1e1e2e;
            color: #cdd6f4;
        }
        section[data-testid="stSidebar"] {
            background-color: #181825;
        }
        section[data-testid="stSidebar"] * {
            color: #cdd6f4 !important;
        }
        .stApp header {
            background-color: #181825 !important;
        }
        .stTextInput input, .stTextArea textarea, .stSelectbox select {
            background-color: #313244 !important;
            color: #cdd6f4 !important;
            border-color: #45475a !important;
        }
        div[data-baseweb="select"] > div {
            background-color: #313244 !important;
            color: #cdd6f4 !important;
        }
        .match-snippet {
            background-color: #313244 !important;
            border-left-color: #89b4fa !important;
            color: #cdd6f4 !important;
        }
        .stats-card {
            background: #313244 !important;
        }
        .stats-number {
            color: #89b4fa !important;
        }
        .stats-label {
            color: #a6adc8 !important;
        }
        mark {
            background-color: #f9e2af !important;
            color: #1e1e2e !important;
        }
        .stExpander {
            border-color: #45475a !important;
        }
        h1, h2, h3, h4, p, span, label, .stMarkdown {
            color: #cdd6f4 !important;
        }
        /* File uploader / drag-and-drop box */
        [data-testid="stFileUploader"],
        [data-testid="stFileUploader"] * {
            color: #cdd6f4 !important;
        }
        [data-testid="stFileUploader"] section {
            background-color: #313244 !important;
            border-color: #45475a !important;
        }
        [data-testid="stFileUploader"] section[data-testid="stFileUploaderDropzone"] {
            background-color: #313244 !important;
            border-color: #585b70 !important;
        }
        [data-testid="stFileUploaderDropzone"] span,
        [data-testid="stFileUploaderDropzone"] small,
        [data-testid="stFileUploaderDropzone"] div {
            color: #a6adc8 !important;
        }
        [data-testid="stFileUploaderDropzone"] button {
            background-color: #45475a !important;
            color: #cdd6f4 !important;
            border-color: #585b70 !important;
        }
        /* ── Dark mode: Metric cards ── */
        [data-testid="stMetricValue"] {
            color: #cdd6f4 !important;
        }
        [data-testid="stMetricLabel"] {
            color: #a6adc8 !important;
        }
        /* ── Dark mode: Disabled textarea (preview text pane) ── */
        .stTextArea textarea:disabled,
        .stTextArea textarea[disabled] {
            background-color: #313244 !important;
            color: #bac2de !important;
            -webkit-text-fill-color: #bac2de !important;
        }
        /* ── Dark mode: Form styling ── */
        [data-testid="stForm"] {
            border-color: #45475a !important;
            background-color: #1e1e2e !important;
        }
        [data-testid="stFormSubmitButton"] button {
            background-color: #89b4fa !important;
            color: #1e1e2e !important;
            border-color: #89b4fa !important;
        }
        /* ── Dark mode: Secondary / pagination buttons ── */
        button[kind="secondary"],
        [data-testid="stBaseButton-secondary"] {
            background-color: #313244 !important;
            color: #cdd6f4 !important;
            border-color: #45475a !important;
        }
        button[kind="secondary"]:hover,
        [data-testid="stBaseButton-secondary"]:hover {
            background-color: #45475a !important;
            border-color: #585b70 !important;
        }
        button[kind="secondary"]:disabled,
        [data-testid="stBaseButton-secondary"]:disabled {
            background-color: #181825 !important;
            color: #585b70 !important;
            border-color: #313244 !important;
        }
        /* ── Dark mode: Alert boxes (success / info / warning) ── */
        [data-testid="stAlert"] {
            background-color: #313244 !important;
            color: #cdd6f4 !important;
        }
        /* ── Dark mode: Slider labels ── */
        .stSlider [data-testid="stTickBarMin"],
        .stSlider [data-testid="stTickBarMax"] {
            color: #cdd6f4 !important;
        }
        /* ── Dark mode: Download button ── */
        [data-testid="stDownloadButton"] button {
            background-color: #45475a !important;
            color: #cdd6f4 !important;
            border-color: #585b70 !important;
        }
        /* ── Dark mode: Selectbox dropdown ── */
        [data-baseweb="popover"] {
            background-color: #313244 !important;
        }
        [data-baseweb="popover"] li {
            background-color: #313244 !important;
            color: #cdd6f4 !important;
        }
        [data-baseweb="popover"] li:hover {
            background-color: #45475a !important;
        }
        /* ── Dark mode: Checkbox ── */
        .stCheckbox label span {
            color: #cdd6f4 !important;
        }
    </style>
    """, unsafe_allow_html=True)


# ─── Initialize Database ───────────────────────────────────────────────────
init_db()


# ─── Session State Defaults ────────────────────────────────────────────────
if "search_results" not in st.session_state:
    st.session_state.search_results = None
if "last_query" not in st.session_state:
    st.session_state.last_query = ""
if "indexing_in_progress" not in st.session_state:
    st.session_state.indexing_in_progress = False
if "preview_state" not in st.session_state:
    st.session_state.preview_state = {}
if "uploaded_processed" not in st.session_state:
    st.session_state.uploaded_processed = set()
if "results_page" not in st.session_state:
    st.session_state.results_page = 0
if "search_history" not in st.session_state:
    st.session_state.search_history = _app_config.get("search_history", [])
if "search_time" not in st.session_state:
    st.session_state.search_time = 0.0
if "expand_all" not in st.session_state:
    st.session_state.expand_all = True


# ─── Sidebar ────────────────────────────────────────────────────────────────

# Theme toggle — fixed in top-right corner of page
st.markdown(
    '<div class="theme-toggle-row" id="theme-toggle-anchor"></div>',
    unsafe_allow_html=True,
)
_toggle_col1, _toggle_col2 = st.columns([20, 1])
with _toggle_col2:
    st.toggle("🌙", key="dark_mode", help="Toggle dark mode / light mode",
             disabled=st.session_state.get("indexing_in_progress", False))

with st.sidebar:
    st.title("🧭 Meridian")
    st.markdown("---")

    # Folder path input
    st.subheader("Index Settings")
    folder_path = st.text_input(
        "PDF Folder Path",
        value=st.session_state.get("folder_path", _app_config.get("folder_path", "")),
        placeholder=r"C:\Documents\PDFs or \\server\share\pdfs",
        help="Enter the path to a folder containing PDF files to index."
    )
    st.session_state.folder_path = folder_path
    # Persist folder path across browser sessions
    if folder_path and folder_path != _app_config.get("folder_path"):
        _app_config["folder_path"] = folder_path
        _save_config(_app_config)

    # OCR toggle
    use_ocr = st.checkbox(
        "Enable OCR for scanned PDFs",
        value=True,
        help="Uses Tesseract OCR for pages that don't contain selectable text. Slower but handles scanned documents."
    )

    # OCR status
    if use_ocr:
        if is_tesseract_available():
            st.success("✅ Tesseract OCR available")
        else:
            st.warning("⚠️ Tesseract not found. Install it for OCR support.\n\nText-based PDFs will still work fine.")

    # Index buttons
    col1, col2 = st.columns(2)
    with col1:
        index_btn = st.button("📥 Index", use_container_width=True, type="primary")
    with col2:
        reindex_btn = st.button("🔄 Re-index", use_container_width=True)

    # Clear index — styled as red danger button
    st.markdown(
        """<style>
        button[kind="secondary"]:has(p:contains("Clear Index")),
        [data-testid="stBaseButton-secondary"]:has(div:contains("Clear Index")) {
            background-color: #dc3545 !important;
            color: white !important;
            border-color: #dc3545 !important;
        }
        button[kind="secondary"]:has(p:contains("Clear Index")):hover,
        [data-testid="stBaseButton-secondary"]:has(div:contains("Clear Index")):hover {
            background-color: #bb2d3b !important;
            border-color: #b02a37 !important;
        }
        </style>""",
        unsafe_allow_html=True,
    )

    if "confirm_clear" not in st.session_state:
        st.session_state.confirm_clear = False

    if not st.session_state.confirm_clear:
        if st.button("🗑️ Clear Index", use_container_width=True, key="clear_idx_btn"):
            st.session_state.confirm_clear = True
            st.rerun()
    else:
        st.warning("⚠️ This will permanently delete **all** indexed data.")
        confirm_col1, confirm_col2 = st.columns(2)
        with confirm_col1:
            if st.button("✅ Yes, clear", use_container_width=True, key="confirm_yes"):
                clear_index()
                st.session_state.search_results = None
                st.session_state.last_query = ""
                st.session_state.confirm_clear = False
                st.toast("Index cleared successfully.", icon="🗑️")
                st.rerun()
        with confirm_col2:
            if st.button("❌ Cancel", use_container_width=True, key="confirm_no"):
                st.session_state.confirm_clear = False
                st.rerun()

    # Upload section
    st.markdown("---")
    st.subheader("Upload PDFs")
    uploaded_files = st.file_uploader(
        "Drag & drop PDFs here",
        type=["pdf"],
        accept_multiple_files=True,
        help="Upload individual PDF files to search. They'll be saved to a temporary location and indexed."
    )

    # Index stats
    st.markdown("---")
    st.subheader("Index Statistics")
    stats = get_index_stats()
    stat_cols = st.columns(3)
    with stat_cols[0]:
        st.markdown(
            f'<div class="stats-card"><div class="stats-number">{stats["file_count"]}</div>'
            f'<div class="stats-label">Files</div></div>',
            unsafe_allow_html=True
        )
    with stat_cols[1]:
        st.markdown(
            f'<div class="stats-card"><div class="stats-number">{stats["page_count"]}</div>'
            f'<div class="stats-label">Pages</div></div>',
            unsafe_allow_html=True
        )
    with stat_cols[2]:
        last = stats["last_indexed"]
        if last:
            # Format timestamp
            display_time = last[:16].replace("T", " ")
        else:
            display_time = "Never"
        st.markdown(
            f'<div class="stats-card"><div class="stats-number" style="font-size:0.95em">{display_time}</div>'
            f'<div class="stats-label">Last Indexed</div></div>',
            unsafe_allow_html=True
        )


# ─── Handle Indexing ────────────────────────────────────────────────────────
def run_indexing(folder: str, force: bool = False, use_ocr_flag: bool = True):
    """Run the indexing process with progress feedback."""
    if not folder or not os.path.isdir(folder):
        st.error(f"❌ Invalid folder path: '{folder}'")
        return

    pdfs = list_pdfs(folder)
    if not pdfs:
        st.warning(f"No PDF files found in: {folder}")
        return

    st.session_state.indexing_in_progress = True

    progress_bar = st.progress(0, text="Starting indexing...")
    status_text = st.empty()
    results_container = st.container()

    indexed = 0
    skipped = 0
    errors = 0
    total = len(pdfs)

    def file_callback(file_idx, total_files, filename):
        nonlocal indexed, skipped
        progress_bar.progress(
            file_idx / total_files,
            text=f"Processing file {file_idx}/{total_files}: {filename}"
        )

    results = index_folder(
        folder,
        use_ocr=use_ocr_flag,
        force=force,
        file_callback=file_callback,
    )

    for r in results:
        if r["status"] == "indexed":
            indexed += 1
        elif r["status"] == "skipped":
            skipped += 1
        elif r["status"] == "error":
            errors += 1

    progress_bar.progress(1.0, text="Indexing complete!")

    with results_container:
        col1, col2, col3 = st.columns(3)
        col1.metric("Indexed", indexed)
        col2.metric("Skipped (unchanged)", skipped)
        col3.metric("Errors", errors)

        if errors > 0:
            with st.expander("⚠️ Error details"):
                for r in results:
                    if r["status"] == "error":
                        st.error(f"**{r['filename']}**: {r.get('error', 'Unknown error')}")

    st.session_state.indexing_in_progress = False


def handle_uploads(files):
    """Save uploaded PDFs to a temp directory and index them."""
    if not files:
        return

    upload_dir = os.path.join(os.path.dirname(__file__), "_uploads")
    os.makedirs(upload_dir, exist_ok=True)

    for uploaded_file in files:
        save_path = os.path.join(upload_dir, uploaded_file.name)
        with open(save_path, "wb") as f:
            f.write(uploaded_file.getbuffer())

    run_indexing(upload_dir, force=True, use_ocr_flag=use_ocr)
    st.success(f"✅ Uploaded and indexed {len(files)} file(s)")


# Process indexing requests
if index_btn:
    run_indexing(folder_path, force=False, use_ocr_flag=use_ocr)

if reindex_btn:
    run_indexing(folder_path, force=True, use_ocr_flag=use_ocr)

if uploaded_files:
    # Guard against re-processing on every Streamlit rerun
    upload_names = frozenset(f.name for f in uploaded_files)
    if upload_names != st.session_state.uploaded_processed:
        handle_uploads(uploaded_files)
        st.session_state.uploaded_processed = upload_names


# ─── Main Search UI ─────────────────────────────────────────────────────────
st.header("🔍 Meridian Search")

_prefill = st.session_state.get("last_query", "")

with st.form(key="search_form"):
    # Search input row
    search_col, options_col = st.columns([3, 1])

    with search_col:
        query = st.text_input(
            "Search",
            value=_prefill,
            placeholder='Enter search term — e.g. "purchase order", invoice AND approved, approv*',
            label_visibility="collapsed",
        )

    with options_col:
        search_mode = st.selectbox(
            "Mode",
            ["Full-Text (FTS5)", "Substring"],
            label_visibility="collapsed",
            help=(
                "**Full-Text (FTS5):** Fast, ranked search powered by SQLite FTS5. "
                "Supports phrases (\"purchase order\"), boolean operators (AND, OR, NOT), "
                "prefix matching (approv*), and proximity search (NEAR). "
                "Results are ranked by relevance.\n\n"
                "**Substring:** Simple contains-match that finds the exact text anywhere on a page. "
                "Supports case-sensitive toggle. Best for short, exact strings or special characters "
                "that FTS5 might tokenize differently."
            ),
        )

    # Exclusion field
    exclude_terms = st.text_input(
        "Exclude",
        value="",
        placeholder='Exclude phrases — e.g. "safety chain", "safety valve"  (comma-separated)',
        help=(
            "Enter one or more phrases to **exclude** from results, separated by commas. "
            "Any page containing an excluded phrase will be filtered out.\n\n"
            "**Example:** Searching for `safety` with exclusion `safety chain` will return "
            "pages that mention \"safety\" but **not** those that contain \"safety chain\"."
        ),
    )

    # Advanced options
    with st.expander("⚙️ Search Options"):
        adv_col1, adv_col2 = st.columns(2)
        with adv_col1:
            case_sensitive = st.checkbox("Case sensitive", value=False, disabled=search_mode == "Full-Text (FTS5)")
        with adv_col2:
            max_results = st.slider("Max results", 10, 1000, 200, step=10)

        st.markdown("""
        **FTS5 Query Syntax:**
        | Syntax | Example | Meaning |
        |--------|---------|---------|
        | Simple term | `invoice` | Pages containing "invoice" |
        | Phrase | `"purchase order"` | Exact phrase match |
        | AND | `invoice AND approved` | Both terms must appear |
        | OR | `invoice OR receipt` | Either term |
        | NOT | `invoice NOT draft` | First term but not second |
        | Prefix | `approv*` | Words starting with "approv" |
        | NEAR | `NEAR(invoice approved, 5)` | Terms within 5 words |
        """)

    # Search button (pressing Enter in any field also submits)
    search_submitted = st.form_submit_button("🔍 Search", type="primary", use_container_width=True)

# Recent searches — compact pill-style chips
if st.session_state.search_history:
    _hist_items = st.session_state.search_history
    # Build one row of columns: label + up to 8 pills + clear button
    _max_pills = min(len(_hist_items), 8)
    _pill_cols = st.columns([1.2] + [1] * _max_pills + [0.5])
    with _pill_cols[0]:
        st.caption("Recent:")
    for _i in range(_max_pills):
        with _pill_cols[_i + 1]:
            if st.button(
                _hist_items[_i],
                key=f"hist_pill_{_i}",
                use_container_width=True,
            ):
                st.session_state.last_query = _hist_items[_i]
                st.rerun()
    with _pill_cols[-1]:
        if st.button("✕", key="clear_history", help="Clear search history"):
            st.session_state.search_history = []
            _app_config["search_history"] = []
            _save_config(_app_config)
            st.rerun()

# Run search when form is submitted
if search_submitted and query.strip():
    mode = "fulltext" if search_mode == "Full-Text (FTS5)" else "substring"
    t0 = time.perf_counter()
    search_results = search(
        query,
        mode=mode,
        case_sensitive=case_sensitive,
        limit=max_results,
        exclude=exclude_terms,
    )
    elapsed = time.perf_counter() - t0
    st.session_state.search_results = search_results
    st.session_state.last_query = query
    st.session_state.search_time = elapsed
    st.session_state.results_page = 0
    st.session_state.search_mode = mode
    st.session_state.search_max_results = max_results
    # Add to search history (most recent first, dedup, cap at 15)
    history = st.session_state.search_history
    if query in history:
        history.remove(query)
    history.insert(0, query)
    st.session_state.search_history = history[:15]
    _app_config["search_history"] = st.session_state.search_history
    _save_config(_app_config)


# ─── Display Results ────────────────────────────────────────────────────────
results = st.session_state.search_results

if results is not None:
    if results["total_matches"] == 0:
        st.info(f'No results found for "{results["query"]}"')
    else:
        # Summary bar with timing and clear button
        elapsed = st.session_state.get("search_time", 0)
        time_str = f" in **{elapsed:.2f}s**" if elapsed > 0 else ""
        summary_col, clear_col = st.columns([5, 1])
        with summary_col:
            st.success(
                f'Found **{results["total_matches"]}** match(es) across '
                f'**{results["total_files"]}** file(s){time_str}'
            )
        with clear_col:
            if st.button("✕ Clear", key="clear_results", help="Clear search results"):
                st.session_state.search_results = None
                st.session_state.last_query = ""
                st.session_state.search_time = 0.0
                st.rerun()

        # ─── Result controls + pagination (single row) ─────────
        RESULTS_PER_PAGE = 10
        all_groups = list(results["results"])  # copy for sorting

        ctrl_sort, ctrl_prev, ctrl_next = st.columns([2, 1, 1])
        with ctrl_sort:
            sort_order = st.selectbox(
                "Sort by",
                ["Most Matches", "Filename A → Z", "Filename Z → A"],
                label_visibility="collapsed",
                help="Sort file results",
            )

        # Apply sort
        if sort_order == "Filename A → Z":
            all_groups.sort(key=lambda g: g["filename"].lower())
        elif sort_order == "Filename Z → A":
            all_groups.sort(key=lambda g: g["filename"].lower(), reverse=True)
        # else: default is by match count (already sorted)

        total_pages = max(1, -(-len(all_groups) // RESULTS_PER_PAGE))  # ceil division
        current_page = min(st.session_state.results_page, total_pages - 1)
        start_idx = current_page * RESULTS_PER_PAGE
        page_groups = all_groups[start_idx:start_idx + RESULTS_PER_PAGE]

        with ctrl_prev:
            if st.button("◀ Previous", disabled=(current_page == 0 or total_pages <= 1),
                         key="pg_prev_top", use_container_width=True):
                st.session_state.results_page = current_page - 1
                st.rerun()
        with ctrl_next:
            if st.button("Next ▶", disabled=(current_page >= total_pages - 1 or total_pages <= 1),
                         key="pg_next_top", use_container_width=True):
                st.session_state.results_page = current_page + 1
                st.rerun()

        # Expand all toggle + page info + remove selected
        exp_col, pg_info_col, remove_col = st.columns([2, 2, 1])
        with exp_col:
            expand_all = st.checkbox("Expand all", value=st.session_state.expand_all, key="expand_toggle")
            st.session_state.expand_all = expand_all
        with pg_info_col:
            if total_pages > 1:
                st.markdown(f"**Page {current_page + 1} of {total_pages}** ({len(all_groups)} files)")
        with remove_col:
            remove_selected_btn = st.button("🗑️ Remove Selected", key="remove_selected_btn",
                                            help="Remove checked pages from the index")

        # Handle remove-selected action
        if remove_selected_btn:
            _pages_to_remove = []
            for fg in all_groups:
                for m in fg["matches"]:
                    _key = f"unidx_{fg['filepath']}_{m['page_number']}"
                    if st.session_state.get(_key, False):
                        _pages_to_remove.append((fg["filepath"], m["page_number"]))
            if _pages_to_remove:
                removed = delete_pages(_pages_to_remove)
                # Clear checkbox states
                for fp, pn in _pages_to_remove:
                    st.session_state.pop(f"unidx_{fp}_{pn}", None)
                st.toast(f"Removed {removed} page(s) from index.", icon="🗑️")
                # Re-run search to refresh results
                if st.session_state.last_query:
                    _mode = st.session_state.get("search_mode", "fulltext")
                    _max = st.session_state.get("search_max_results", 200)
                    st.session_state.search_results = search(
                        st.session_state.last_query, mode=_mode, limit=_max,
                    )
                st.rerun()
            else:
                st.warning("No pages selected. Check the 🗑️ boxes next to pages you want to remove.")

        # Results grouped by file (current page)
        for file_group in page_groups:
            filename = file_group["filename"]
            filepath = file_group["filepath"]
            match_count = file_group["match_count"]

            # File info for header
            info_parts = [f"{match_count} match(es)"]
            total_pg = get_page_count(filepath)
            if total_pg > 0:
                info_parts.append(f"{total_pg} pg")
            try:
                fsize = os.path.getsize(filepath)
                if fsize >= 1_048_576:
                    info_parts.append(f"{fsize / 1_048_576:.1f} MB")
                else:
                    info_parts.append(f"{fsize / 1024:.0f} KB")
            except Exception:
                pass

            with st.expander(
                f"📄 **{filename}** — {' · '.join(info_parts)}",
                expanded=expand_all
            ):
                # ── Contract Metadata Card (file-level) ──
                meta = get_file_metadata(filepath)
                if meta and any(meta.get(k) for k in ("project_name", "description", "location", "costs")):
                    dark = st.session_state.get("dark_mode", False)
                    bg = "#313244" if dark else "#f0f4ff"
                    border_clr = "#89b4fa" if dark else "#1a73e8"
                    txt_clr = "#cdd6f4" if dark else "#1e1e2e"
                    lbl_clr = "#a6adc8" if dark else "#555"
                    cost_bg = "#45475a" if dark else "#e8f0fe"

                    meta_html = f'<div style="background:{bg};border:1px solid {border_clr};border-radius:8px;padding:14px 18px;margin-bottom:12px;color:{txt_clr}">'
                    meta_html += f'<div style="font-weight:700;font-size:1.05em;margin-bottom:8px;color:{border_clr}">📋 Contract Metadata</div>'

                    if meta.get("project_name"):
                        meta_html += f'<div style="margin-bottom:6px"><span style="color:{lbl_clr};font-weight:600">Project Name:</span> {meta["project_name"]}</div>'
                    if meta.get("description"):
                        meta_html += f'<div style="margin-bottom:6px"><span style="color:{lbl_clr};font-weight:600">Description:</span> {meta["description"]}</div>'
                    if meta.get("location"):
                        meta_html += f'<div style="margin-bottom:6px"><span style="color:{lbl_clr};font-weight:600">Location:</span> {meta["location"]}</div>'
                    if meta.get("costs"):
                        meta_html += f'<div style="margin-bottom:4px"><span style="color:{lbl_clr};font-weight:600">Costs:</span></div>'
                        meta_html += '<div style="margin-left:12px">'
                        _costs_total = 0.0
                        for cost in meta["costs"][:10]:
                            _raw = cost['amount']
                            try:
                                _val = float(str(_raw).replace('$', '').replace(',', ''))
                                amt = f"${_val:,.2f}"
                                _costs_total += _val
                            except (ValueError, TypeError):
                                amt = str(_raw)
                            desc = cost.get("description", "")
                            meta_html += f'<div style="background:{cost_bg};border-radius:4px;padding:3px 8px;margin:2px 0;font-size:0.92em">{amt}'
                            if desc:
                                meta_html += f' — {desc}'
                            meta_html += '</div>'
                        # Costs total row
                        if _costs_total > 0:
                            meta_html += (
                                f'<div style="background:{cost_bg};border-radius:4px;padding:3px 8px;'
                                f'margin:6px 0 2px 0;font-size:0.92em;font-weight:700;'
                                f'border-top:2px solid {border_clr}">'
                                f'Total: ${_costs_total:,.2f}</div>'
                            )
                        meta_html += '</div>'

                    meta_html += '</div>'
                    st.markdown(meta_html, unsafe_allow_html=True)

                for match in file_group["matches"]:
                    page_num = match["page_number"]
                    snippet = match.get("snippet", "")
                    method = match.get("extraction_method", "")

                    # Match header with unindex checkbox
                    method_badge = ""
                    if method == "ocr":
                        method_badge = " 🔤 OCR"

                    _pg_hdr_col, _pg_chk_col = st.columns([5, 1])
                    with _pg_hdr_col:
                        st.markdown(
                            f"**Page {page_num}**{method_badge}",
                        )
                    with _pg_chk_col:
                        st.checkbox("🗑️", key=f"unidx_{filepath}_{page_num}",
                                    help=f"Select page {page_num} for removal from index")

                    # Snippet with highlighting
                    if snippet:
                        st.markdown(
                            f'<div class="match-snippet">{snippet}</div>',
                            unsafe_allow_html=True,
                        )

                    # Preview + Open Source buttons
                    preview_key = f"preview_{filepath}_{page_num}"
                    open_key = f"open_{filepath}_{page_num}"
                    btn_col, open_col, spacer_col = st.columns([1, 1, 4])
                    with btn_col:
                        if st.button(
                            f"👁️ Preview Page {page_num}",
                            key=preview_key,
                        ):
                            # Toggle preview state
                            current = st.session_state.preview_state.get(preview_key, False)
                            st.session_state.preview_state[preview_key] = not current
                    with open_col:
                        if st.button(
                            "📂 Open Source PDF",
                            key=open_key,
                        ):
                            if os.path.isfile(filepath):
                                subprocess.Popen(
                                    ["cmd", "/c", "start", "", filepath],
                                    shell=False,
                                    stdout=subprocess.DEVNULL,
                                    stderr=subprocess.DEVNULL,
                                )
                                st.toast(f"Opening {filename}...", icon="📂")
                            else:
                                st.error(f"File not found: {filepath}")

                    # Show preview if toggled on
                    if st.session_state.preview_state.get(preview_key, False):
                        # Page navigation
                        nav_page_key = f"nav_pg_{filepath}_{page_num}"
                        if nav_page_key not in st.session_state:
                            st.session_state[nav_page_key] = page_num
                        current_view_pg = st.session_state[nav_page_key]
                        view_total = total_pg if total_pg > 0 else max(get_page_count(filepath), 1)

                        nav_prev_col, nav_info_col, nav_next_col = st.columns([1, 2, 1])
                        with nav_prev_col:
                            if st.button("◀ Prev Page", disabled=current_view_pg <= 1,
                                         key=f"pprev_{filepath}_{page_num}", use_container_width=True):
                                st.session_state[nav_page_key] = current_view_pg - 1
                                st.rerun()
                        with nav_info_col:
                            st.markdown(
                                f"<div style='text-align:center;padding-top:6px'>"
                                f"<b>Viewing page {current_view_pg} of {view_total}</b></div>",
                                unsafe_allow_html=True,
                            )
                        with nav_next_col:
                            if st.button("Next Page ▶", disabled=current_view_pg >= view_total,
                                         key=f"pnext_{filepath}_{page_num}", use_container_width=True):
                                st.session_state[nav_page_key] = current_view_pg + 1
                                st.rerun()

                        with st.spinner(f"Rendering page {current_view_pg}..."):
                            img_bytes = render_page(
                                filepath,
                                current_view_pg,
                                highlight_term=st.session_state.last_query or None,
                            )
                            if img_bytes:
                                # Download highlighted PNG
                                st.download_button(
                                    "💾 Save Page as PNG",
                                    data=img_bytes,
                                    file_name=f"{os.path.splitext(filename)[0]}_page{current_view_pg}.png",
                                    mime="image/png",
                                    key=f"dl_{filepath}_{page_num}",
                                )
                                preview_col, text_col = st.columns([1, 1])
                                with preview_col:
                                    st.image(
                                        img_bytes,
                                        caption=f"{filename} — Page {current_view_pg}",
                                        use_container_width=True,
                                    )
                                with text_col:
                                    st.markdown("**Extracted Text:**")
                                    conn = get_connection()
                                    try:
                                        row = conn.execute(
                                            "SELECT text FROM pages WHERE filepath = ? AND page_number = ?",
                                            (filepath, current_view_pg)
                                        ).fetchone()
                                        if row:
                                            st.text_area(
                                                "Page text",
                                                value=row["text"],
                                                height=500,
                                                label_visibility="collapsed",
                                                disabled=True,
                                            )
                                    finally:
                                        conn.close()
                            else:
                                st.error(f"Failed to render page {current_view_pg}")

                    st.markdown("---")

        # Pagination controls (bottom)
        if total_pages > 1:
            st.markdown("---")
            pg_b_prev, pg_b_info, pg_b_next = st.columns([1, 2, 1])
            with pg_b_prev:
                if st.button("◀ Previous", disabled=current_page == 0, key="pg_prev_bot", use_container_width=True):
                    st.session_state.results_page = current_page - 1
                    st.rerun()
            with pg_b_info:
                st.markdown(f"<div style='text-align:center;padding-top:6px'><b>Page {current_page + 1} of {total_pages}</b></div>", unsafe_allow_html=True)
            with pg_b_next:
                if st.button("Next ▶", disabled=current_page >= total_pages - 1, key="pg_next_bot", use_container_width=True):
                    st.session_state.results_page = current_page + 1
                    st.rerun()

        # ─── Export to Spreadsheet ────────────────────────────────────
        st.markdown("---")
        st.subheader("📊 Export Results")

        if st.button("📥 Generate Spreadsheet", type="primary"):
            try:
                import openpyxl
                from openpyxl.styles import Font, PatternFill, Alignment, Border, Side

                wb = openpyxl.Workbook()
                ws = wb.active
                ws.title = "Search Results"

                # Header styling
                header_font = Font(bold=True, color="FFFFFF", size=11)
                header_fill = PatternFill(start_color="1A73E8", end_color="1A73E8", fill_type="solid")
                header_alignment = Alignment(horizontal="center", vertical="center", wrap_text=True)
                thin_border = Border(
                    left=Side(style="thin"),
                    right=Side(style="thin"),
                    top=Side(style="thin"),
                    bottom=Side(style="thin"),
                )

                headers = ["Keyword", "PDF File Name", "PDF File Location", "Page Number", "Extraction Method", "Snippet",
                           "Project Name", "Description", "Location", "Costs", "Contract Year"]
                for col_num, header in enumerate(headers, 1):
                    cell = ws.cell(row=1, column=col_num, value=header)
                    cell.font = header_font
                    cell.fill = header_fill
                    cell.alignment = header_alignment
                    cell.border = thin_border

                # Cache metadata per file to avoid repeated DB lookups
                _meta_cache = {}

                # Data rows
                row_num = 2
                for file_group in results["results"]:
                    fp = file_group["filepath"]
                    if fp not in _meta_cache:
                        _meta_cache[fp] = get_file_metadata(fp) or {}
                    meta = _meta_cache[fp]

                    # Format costs as readable string
                    costs_str = ""
                    if meta.get("costs"):
                        cost_lines = []
                        _total = 0.0
                        for c in meta["costs"]:
                            _raw = c['amount']
                            try:
                                _val = float(str(_raw).replace('$', '').replace(',', ''))
                                line = f"${_val:,.2f}"
                                _total += _val
                            except (ValueError, TypeError):
                                line = str(_raw)
                            if c.get("description"):
                                line += f" — {c['description']}"
                            cost_lines.append(line)
                        if _total > 0:
                            cost_lines.append(f"TOTAL: ${_total:,.2f}")
                        costs_str = "; ".join(cost_lines)

                    contract_year = _extract_contract_year(file_group["filename"])

                    for match in file_group["matches"]:
                        # Strip HTML tags from snippet for clean spreadsheet output
                        clean_snippet = re.sub(r"<[^>]+>", "", match.get("snippet", ""))

                        ws.cell(row=row_num, column=1, value=results["query"]).border = thin_border
                        ws.cell(row=row_num, column=2, value=file_group["filename"]).border = thin_border
                        ws.cell(row=row_num, column=3, value=file_group["filepath"]).border = thin_border
                        ws.cell(row=row_num, column=4, value=match["page_number"]).border = thin_border
                        ws.cell(row=row_num, column=5, value=match.get("extraction_method", "text")).border = thin_border
                        ws.cell(row=row_num, column=6, value=clean_snippet).border = thin_border
                        ws.cell(row=row_num, column=7, value=meta.get("project_name", "")).border = thin_border
                        ws.cell(row=row_num, column=8, value=meta.get("description", "")).border = thin_border
                        ws.cell(row=row_num, column=9, value=meta.get("location", "")).border = thin_border
                        ws.cell(row=row_num, column=10, value=costs_str).border = thin_border
                        ws.cell(row=row_num, column=11, value=contract_year).border = thin_border
                        row_num += 1

                # Auto-fit column widths (approximate)
                col_widths = {"A": 20, "B": 35, "C": 60, "D": 12, "E": 16, "F": 80,
                              "G": 30, "H": 45, "I": 25, "J": 60, "K": 15}
                for col_letter, width in col_widths.items():
                    ws.column_dimensions[col_letter].width = width

                # Freeze header row
                ws.freeze_panes = "A2"

                # Save to bytes
                buffer = io.BytesIO()
                wb.save(buffer)
                buffer.seek(0)

                timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
                safe_query = re.sub(r'[^\w\s-]', '', results['query'])[:30].strip()
                filename_xlsx = f"meridian_{safe_query}_{timestamp}.xlsx"

                st.download_button(
                    label="⬇️ Download Excel File",
                    data=buffer,
                    file_name=filename_xlsx,
                    mime="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
                )
                st.success(f"Spreadsheet generated: **{row_num - 2}** rows across **{results['total_files']}** file(s)")

            except ImportError:
                st.error("❌ `openpyxl` is required for Excel export. Run: `pip install openpyxl`")
            except Exception as e:
                st.error(f"❌ Failed to generate spreadsheet: {e}")

elif stats["file_count"] == 0:
    # Empty state — no index yet
    st.markdown("""
    ### 👋 Welcome to Meridian

    **Get started in 3 steps:**
    1. Enter a folder path containing PDFs in the sidebar (or upload files)
    2. Click **Index** to extract and index all text
    3. Type a search term above to find matches

    Meridian supports both **text-based** and **scanned PDFs** (via OCR).
    """)
else:
    # Index exists but no search yet
    st.markdown(
        f"*{stats['file_count']} file(s) and {stats['page_count']} page(s) indexed. "
        f"Enter a search term above to begin.*"
    )

# ─── Footer Tagline ─────────────────────────────────────────────────────────
st.markdown(
    '<div style="position:fixed;bottom:8px;left:12px;font-size:0.72em;'
    'color:#888;opacity:0.85;z-index:9999;">'
    'Built with ❤️ by the Seaboard Innovation Team</div>',
    unsafe_allow_html=True,
)
