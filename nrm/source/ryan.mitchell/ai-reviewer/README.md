# AI Code Reviewer PoC

This PoC compares three code review approaches against the same benchmark input:

| Option | Execution model | Purpose in the comparison |
|--------|------------------|---------------------------|
| API | Claude via Anthropic API | Best quality cloud LLM baseline |
| Local | Qwen via llama-cpp-python | Lower-cost self-hosted LLM baseline |
| SonarQube | Static analysis in Azure DevOps | Traditional SAST baseline |

The ACR smoke test in [pipelines/test_acr_pipeline.yml](../../pipelines/test_acr_pipeline.yml) is the deployment foundation for this PoC. The comparison pipeline should be treated as an evaluation workflow layered on top of that known-good ACR path.

## Current Issues In The Original Plan

The original PoC shape had four issues that would have made the comparison weak:

1. SonarQube was mentioned but not actually executed.
2. Accuracy was inferred from raw issue counts instead of benchmarked against expected findings.
3. Speed and cost were not captured in the result payloads.
4. A single pipeline run could be mistaken for a real evaluation even though LLM outputs are non-deterministic.

This folder now addresses the first three directly and documents the fourth as an evaluation rule.

## Output Format

All AI runs return the same JSON structure plus metadata for comparison:

```json
{
  "score": 3,
  "issues": [
    {
      "severity": "critical",
      "line": 26,
      "category": "injection",
      "description": "SQL query built via string concatenation",
      "suggestion": "Use parameterized queries"
    }
  ],
  "_meta": {
    "mode": "api",
    "provider": "anthropic",
    "model": "claude-sonnet-4-20250514",
    "analysis_seconds": 2.418,
    "prompt_tokens": 1203,
    "completion_tokens": 294,
    "estimated_cost_usd": 0.012345,
    "target_file": "bad_example.py"
  }
}
```

SonarQube findings are normalized into the same issue schema in the pipeline before comparison.

## Benchmark Baseline

The benchmark expectation for the current synthetic sample lives in [source/ai-reviewer/ground-truth.bad_example.json](ground-truth.bad_example.json). That file is the basis for accuracy metrics in the compare stage.

For this PoC, accuracy should be reported as:

- Precision: how many reported issues matched expected findings.
- Recall: how many expected findings were detected.
- False positives: reported findings that do not map to the benchmark.
- False negatives: expected findings that were missed.

The current comparison uses category plus near-line matching with a small line tolerance. That is not perfect, but it is substantially better than comparing total issue counts.

## Best-Practice Evaluation Rules

Use these rules if the PoC is intended to support a platform decision:

1. Run at least three review iterations for each AI option and compare median runtime and median issue counts.
2. Keep the prompt, target file set, and image tags fixed across all options in a given batch.
3. Separate build time from review time; only compare analysis runtime, not Docker build duration.
4. Report direct variable cost separately from infrastructure cost.
5. Use more than one test file before drawing conclusions. The current sample is only a smoke benchmark.
6. Keep SonarQube as a baseline, not as the ground truth. Ground truth should remain explicit and human-curated.

## Pipeline

See [pipelines/azure-pipelines-ai-review.yml](../../pipelines/azure-pipelines-ai-review.yml). The pipeline has three stages:

1. Build: build and push the API and Local images to ACR using the same ACR path already proven by the smoke test.
2. Review: run API and Local reviewers in parallel, with SonarQube available as an optional third lane.
3. Compare: normalize outputs, compute speed and cost metadata, and score each option against the benchmark baseline.

### Required Pipeline Variables

| Variable | Secret? | Description |
|----------|---------|-------------|
| `ANTHROPIC_API_KEY` | Yes | Anthropic API key for API mode |
| `enableSonarQube` | No | Set to `true` to enable the SonarQube lane |
| `SONARQUBE_HOST_URL` | Yes when enabled | SonarQube server URL used for result export |
| `SONARQUBE_TOKEN` | Yes when enabled | Token used to fetch SonarQube issues via API |
| `apiInputCostPerMTokUsd` | No | Optional input token price for API cost estimation |
| `apiOutputCostPerMTokUsd` | No | Optional output token price for API cost estimation |
| `localCostPerHourUsd` | No | Optional local runtime cost estimate |

### ACR Details

- Registry: `mytestacr12345.azurecr.io`
- Service connection: `ACR-Connection`

## Quick Start

```bash
# API mode
export ANTHROPIC_API_KEY=sk-ant-...
export REVIEW_MODE=api
python analyze.py bad_example.py

# Local mode
export REVIEW_MODE=local
export LOCAL_MODEL_PATH=./models/qwen2.5-coder-1.5b-instruct-q4_k_m.gguf
python analyze.py bad_example.py
```
