#!/usr/bin/env bash
set -e

cd "$(dirname "$0")"

if [ ! -d ".venv" ]; then
    echo "Creating virtual environment..."
    python3 -m venv .venv
fi

source .venv/bin/activate
pip install -q -r requirements.txt

echo ""
echo "========================================="
echo "  🥓 Hack-a-Thon — starting on LAN"
echo "========================================="
echo ""

streamlit run app.py --server.address 0.0.0.0 --server.headless true
