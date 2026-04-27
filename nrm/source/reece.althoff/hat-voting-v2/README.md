# 🥓 Hack-a-Thon v2

A Streamlit-based hackathon voting system. No database — state lives in a JSON file.

## Quick Start

**Windows:**
```
run.bat
```

**Mac / Linux:**
```
chmod +x run.sh
./run.sh
```

The app creates a virtual environment, installs dependencies, and starts on `http://0.0.0.0:8501`. The LAN IP is printed in the sidebar so participants can join from their own devices.

## Features

### Participant View
- **Register** — throw your name in the pool
- **Vote** — once voting is open, pick one candidate per category

### Admin View (password: `hat2024`)
- **Draw** — pull random names from the pool (one at a time or all at once)
- **Voting controls** — open/close voting, choose voting mode
- **Categories** — add or remove vote categories
- **Results** — see per-category winners with full tallies
- **Participants** — manage the roster (remove, return to pool)
- **Export** — download results as CSV, view raw JSON
- **Reset** — reset for next round (keeps participants) or full wipe

### Voting Modes
| Mode | Rule |
|------|------|
| **Can't self-vote** | Voters cannot vote for themselves (default) |
| **Drawn can't vote** | People who were drawn cannot vote at all |
| **Free vote** | No restrictions |

## Requirements

- Python 3.10+
- Dependencies installed automatically via `requirements.txt`

## Files

| File | Purpose |
|------|---------|
| `app.py` | Main Streamlit application |
| `requirements.txt` | Python dependencies |
| `run.bat` | Windows launcher |
| `run.sh` | Mac/Linux launcher |
| `data.json` | Auto-created state file (gitignored) |

---

## Workflow Overview

```
Specify → Prototype → Classify → Plan → Tasks → Implement → Release
```

Each phase has a human approval gate — you stay in control while the AI team does the heavy lifting.
