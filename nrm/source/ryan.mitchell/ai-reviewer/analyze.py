#!/usr/bin/env python3
"""
AI Code Reviewer - analyze.py
Shared analysis script for both API and Local modes.

Environment variables:
    REVIEW_MODE     - "api" (Anthropic) or "local" (llama-cpp-python server)
    ANTHROPIC_API_KEY - required when REVIEW_MODE=api
    LOCAL_SERVER_URL  - llama-cpp-python OpenAI-compat endpoint (default: http://127.0.0.1:8080/v1)
    LOCAL_MODEL_PATH  - path to GGUF file (used only when starting server yourself)
    TARGET_FILE       - file to review (overrides CLI arg)
    OUTPUT_FILE       - write JSON results here (default: stdout)
    API_INPUT_COST_PER_MTOK_USD  - optional price input for API cost estimation
    API_OUTPUT_COST_PER_MTOK_USD - optional price input for API cost estimation
    LOCAL_COST_PER_HOUR_USD      - optional price input for local runtime cost estimation
"""

import json
import os
import sys
import time


SYSTEM_PROMPT = """\
You are a senior security-focused code reviewer. Analyse the code provided and
return ONLY a JSON object (no markdown, no backticks) with this schema:

{
  "score": <int 1-10, 10=perfect>,
  "issues": [
    {
      "severity": "<critical|high|medium|low|info>",
      "line": <int or null>,
      "category": "<injection|credentials|crypto|error-handling|style|performance|other>",
      "description": "<one-line description>",
      "suggestion": "<one-line fix suggestion>"
    }
  ]
}

Rules:
- Be thorough: look for SQL injection, command injection, XSS, hardcoded
  credentials, weak crypto, path traversal, race conditions, missing input
  validation, and general code quality.
- If the code is clean, return score 10 and an empty issues list.
- severity must be one of: critical, high, medium, low, info.
- category must be one of: injection, credentials, crypto, error-handling,
  style, performance, other.
- Return ONLY valid JSON. No commentary outside the JSON object.
"""

API_MODEL = "claude-sonnet-4-20250514"


def build_user_prompt(source_code: str, filename: str) -> str:
    return f"Review the following file (`{filename}`):\n\n```\n{source_code}\n```"


def review_api(source_code: str, filename: str) -> dict:
    import anthropic

    api_key = os.environ.get("ANTHROPIC_API_KEY")
    if not api_key:
        print("ERROR: ANTHROPIC_API_KEY not set", file=sys.stderr)
        sys.exit(1)

    start_time = time.perf_counter()
    client = anthropic.Anthropic(api_key=api_key)
    message = client.messages.create(
        model=API_MODEL,
        max_tokens=4096,
        temperature=0,
        system=SYSTEM_PROMPT,
        messages=[
            {"role": "user", "content": build_user_prompt(source_code, filename)}
        ],
    )
    duration_seconds = round(time.perf_counter() - start_time, 3)

    raw = message.content[0].text
    result = _parse_response(raw)
    usage = getattr(message, "usage", None)
    input_tokens = _read_usage_value(usage, "input_tokens")
    output_tokens = _read_usage_value(usage, "output_tokens")

    result["_meta"] = {
        "mode": "api",
        "provider": "anthropic",
        "model": API_MODEL,
        "analysis_seconds": duration_seconds,
        "prompt_tokens": input_tokens,
        "completion_tokens": output_tokens,
        "estimated_cost_usd": _estimate_api_cost(input_tokens, output_tokens),
    }
    return result


def review_local(source_code: str, filename: str) -> dict:
    import requests

    base_url = os.environ.get("LOCAL_SERVER_URL", "http://127.0.0.1:8080/v1")
    model_name = os.path.basename(
        os.environ.get("LOCAL_MODEL_PATH", "qwen2.5-coder-1.5b-instruct-q4_k_m.gguf")
    )

    _wait_for_server(base_url)

    payload = {
        "messages": [
            {"role": "system", "content": SYSTEM_PROMPT},
            {"role": "user", "content": build_user_prompt(source_code, filename)},
        ],
        "temperature": 0,
        "max_tokens": 4096,
    }

    start_time = time.perf_counter()
    response = requests.post(
        f"{base_url}/chat/completions",
        json=payload,
        timeout=300,
    )
    response.raise_for_status()
    duration_seconds = round(time.perf_counter() - start_time, 3)

    response_json = response.json()
    raw = response_json["choices"][0]["message"]["content"]
    result = _parse_response(raw)
    usage = response_json.get("usage", {})
    prompt_tokens = usage.get("prompt_tokens")
    completion_tokens = usage.get("completion_tokens")

    result["_meta"] = {
        "mode": "local",
        "provider": "llama-cpp-python",
        "model": model_name,
        "analysis_seconds": duration_seconds,
        "prompt_tokens": prompt_tokens,
        "completion_tokens": completion_tokens,
        "estimated_cost_usd": _estimate_local_cost(duration_seconds),
    }
    return result


def _wait_for_server(base_url: str, timeout: int = 120) -> None:
    """Poll the local model server until it responds or times out."""
    import requests

    start = time.time()
    while time.time() - start < timeout:
        try:
            response = requests.get(f"{base_url}/models", timeout=5)
            if response.status_code == 200:
                return
        except requests.ConnectionError:
            pass
        time.sleep(2)

    print("ERROR: Local model server did not become ready", file=sys.stderr)
    sys.exit(1)


def _parse_response(raw: str) -> dict:
    """Extract JSON from the model response, tolerating markdown fences."""
    text = raw.strip()

    if text.startswith("```"):
        first_nl = text.index("\n")
        text = text[first_nl + 1:]
    if text.endswith("```"):
        text = text[: text.rfind("```")]

    text = text.strip()

    try:
        result = json.loads(text)
    except json.JSONDecodeError as exc:
        return {
            "score": 0,
            "issues": [],
            "_parse_error": str(exc),
            "_raw_response": raw[:2000],
        }

    if "score" not in result:
        result["score"] = 0
    if "issues" not in result:
        result["issues"] = []

    return result


def _read_usage_value(usage: object, field_name: str):
    if usage is None:
        return None
    return getattr(usage, field_name, None)


def _estimate_api_cost(input_tokens, output_tokens):
    input_rate = _read_float_env("API_INPUT_COST_PER_MTOK_USD")
    output_rate = _read_float_env("API_OUTPUT_COST_PER_MTOK_USD")
    if input_rate is None or output_rate is None:
        return None

    total_cost = 0.0
    if input_tokens is not None:
        total_cost += (input_tokens / 1_000_000) * input_rate
    if output_tokens is not None:
        total_cost += (output_tokens / 1_000_000) * output_rate
    return round(total_cost, 6)


def _estimate_local_cost(duration_seconds: float):
    hourly_rate = _read_float_env("LOCAL_COST_PER_HOUR_USD")
    if hourly_rate is None:
        return None
    return round((duration_seconds / 3600) * hourly_rate, 6)


def _read_float_env(name: str):
    value = os.environ.get(name)
    if value in (None, ""):
        return None

    try:
        return float(value)
    except ValueError:
        print(f"WARNING: Ignoring invalid numeric environment variable {name}={value!r}", file=sys.stderr)
        return None


def main() -> None:
    mode = os.environ.get("REVIEW_MODE", "api").lower()
    target = os.environ.get("TARGET_FILE") or (sys.argv[1] if len(sys.argv) > 1 else None)
    output_path = os.environ.get("OUTPUT_FILE")

    if not target:
        print("Usage: python analyze.py <file-to-review>", file=sys.stderr)
        print("   or: TARGET_FILE=<path> python analyze.py", file=sys.stderr)
        sys.exit(1)

    if not os.path.isfile(target):
        print(f"ERROR: File not found: {target}", file=sys.stderr)
        sys.exit(1)

    with open(target, "r", encoding="utf-8") as file_handle:
        source_code = file_handle.read()

    filename = os.path.basename(target)
    print(f"[ai-reviewer] mode={mode}  file={filename}  size={len(source_code)} bytes", file=sys.stderr)

    if mode == "api":
        result = review_api(source_code, filename)
    elif mode == "local":
        result = review_local(source_code, filename)
    else:
        print(f"ERROR: Unknown REVIEW_MODE '{mode}'. Use 'api' or 'local'.", file=sys.stderr)
        sys.exit(1)

    result.setdefault("_meta", {})["target_file"] = filename
    output_json = json.dumps(result, indent=2)

    if output_path:
        with open(output_path, "w", encoding="utf-8") as file_handle:
            file_handle.write(output_json)
        print(f"[ai-reviewer] Results written to {output_path}", file=sys.stderr)
    else:
        print(output_json)


if __name__ == "__main__":
    main()
