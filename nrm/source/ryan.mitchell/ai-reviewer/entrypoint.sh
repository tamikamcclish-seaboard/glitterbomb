#!/usr/bin/env bash
# entrypoint.sh — Local mode
# Starts the llama-cpp-python OpenAI-compatible server in the background,
# waits for it to be ready, then runs analyze.py.
set -euo pipefail

MODEL_PATH="${LOCAL_MODEL_PATH:-/models/qwen2.5-coder-1.5b-instruct-q4_k_m.gguf}"
HOST="0.0.0.0"
PORT="8080"

echo "=== Starting llama-cpp-python server ==="
echo "  Model : ${MODEL_PATH}"
echo "  Listen: ${HOST}:${PORT}"

python -m llama_cpp.server \
    --model "${MODEL_PATH}" \
    --host "${HOST}" \
    --port "${PORT}" \
    --n_ctx 4096 \
    --n_threads 4 &

SERVER_PID=$!

# Give the server a moment then verify it's still alive
sleep 3
if ! kill -0 "${SERVER_PID}" 2>/dev/null; then
    echo "ERROR: llama-cpp-python server exited early" >&2
    exit 1
fi

echo "=== Server PID ${SERVER_PID} — handing off to analyze.py ==="
python analyze.py "$@"
EXIT_CODE=$?

# Shut down the server
kill "${SERVER_PID}" 2>/dev/null || true
wait "${SERVER_PID}" 2>/dev/null || true

exit ${EXIT_CODE}
