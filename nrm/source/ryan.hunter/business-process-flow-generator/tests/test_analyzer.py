"""Tests for TextAnalyzer and LLMClient."""
import json
import pytest
from unittest.mock import Mock, patch, MagicMock

from src.analyzer.text_analyzer import TextAnalyzer
from src.analyzer.llm_service import LLMClient
from src.utils.config import Config
from src.utils.exceptions import LLMError, DiagramGenerationError


VALID_LLM_RESPONSE = json.dumps({
    "actors": ["HR Manager", "Vendor", "IT Team"],
    "trigger": "Vendor submits onboarding request",
    "steps": [
        {"step_id": "1", "actor": "Vendor", "description": "Submit onboarding request"},
        {"step_id": "2", "actor": "HR Manager", "description": "Review application"},
        {"step_id": "3", "actor": "IT Team", "description": "Provision system access"}
    ],
    "decisions": [
        {
            "step_id": "D1",
            "condition": "Is background check approved?",
            "yes_path": "Proceed to access provisioning",
            "no_path": "Reject and notify vendor"
        }
    ],
    "assumptions": ["Standard 5-day review period assumed"]
})

SAMPLE_TEXT = """
The vendor submits an onboarding request to HR.
HR Manager reviews the application and requests a background check.
If background check is approved, IT Team provisions system access.
If rejected, vendor is notified.
"""


# ── Fixtures ─────────────────────────────────────────────────────────────────

@pytest.fixture
def mock_config():
    config = Mock(spec=Config)
    config.llm_provider = "claude"
    config.llm_api_key = "test-key"
    config.llm_endpoint = "https://test.openai.azure.com"
    config.llm_model = "claude-3-5-sonnet-20241022"
    return config


@pytest.fixture
def analyzer(mock_config):
    return TextAnalyzer(mock_config)


# ── LLMClient tests ───────────────────────────────────────────────────────────

class TestLLMClient:

    def test_unknown_provider_raises(self, mock_config):
        mock_config.llm_provider = "unknown"
        client = LLMClient(mock_config)
        with pytest.raises(LLMError, match="Unknown LLM provider"):
            client._get_client()

    @patch("src.analyzer.llm_service.anthropic", create=True)
    def test_claude_client_initialized(self, mock_anthropic, mock_config):
        with patch.dict("sys.modules", {"anthropic": mock_anthropic}):
            mock_config.llm_provider = "claude"
            client = LLMClient(mock_config)
            # Just test lazy init path doesn't raise
            mock_anthropic.Anthropic.return_value = MagicMock()

    def test_retry_on_transient_failure(self, mock_config):
        client = LLMClient(mock_config)
        client.MAX_RETRIES = 3
        client.RETRY_DELAY_SECONDS = 0  # No delay in tests

        call_count = 0

        def flaky_call(*args, **kwargs):
            nonlocal call_count
            call_count += 1
            if call_count < 3:
                raise ConnectionError("transient")
            return "success"

        client._call_provider = flaky_call
        result = client.complete("system", "user")
        assert result == "success"
        assert call_count == 3

    def test_raises_after_max_retries(self, mock_config):
        client = LLMClient(mock_config)
        client.MAX_RETRIES = 2
        client.RETRY_DELAY_SECONDS = 0

        client._call_provider = Mock(side_effect=ConnectionError("always fails"))

        with pytest.raises(LLMError, match="failed after"):
            client.complete("system", "user")


# ── TextAnalyzer tests ────────────────────────────────────────────────────────

class TestTextAnalyzer:

    def test_analyze_with_llm_success(self, analyzer):
        analyzer.llm_client.complete = Mock(return_value=VALID_LLM_RESPONSE)
        result = analyzer.analyze(SAMPLE_TEXT)

        assert result["actors"] == ["HR Manager", "Vendor", "IT Team"]
        assert result["trigger"] == "Vendor submits onboarding request"
        assert len(result["steps"]) == 3
        assert len(result["decisions"]) == 1
        assert result["steps"][0]["step_id"] == "1"

    def test_analyze_empty_text_raises(self, analyzer):
        with pytest.raises(DiagramGenerationError, match="empty"):
            analyzer.analyze("")

    def test_analyze_whitespace_text_raises(self, analyzer):
        with pytest.raises(DiagramGenerationError, match="empty"):
            analyzer.analyze("   \n  ")

    def test_falls_back_on_llm_error(self, analyzer):
        analyzer.llm_client.complete = Mock(side_effect=LLMError(
            provider="claude", message="API key invalid"
        ))
        result = analyzer.analyze(SAMPLE_TEXT)
        # Should still return a result via rule-based fallback
        assert "actors" in result
        assert "steps" in result
        assert any("LLM extraction was unavailable" in a for a in result["assumptions"])

    def test_falls_back_on_invalid_json(self, analyzer):
        analyzer.llm_client.complete = Mock(return_value="not valid json {{{")
        result = analyzer.analyze(SAMPLE_TEXT)
        assert "actors" in result
        assert any("LLM extraction was unavailable" in a for a in result["assumptions"])

    def test_validate_entities_missing_key_raises(self, analyzer):
        with pytest.raises(ValueError, match="missing required keys"):
            analyzer._validate_entities({"actors": [], "trigger": "", "steps": []})  # missing keys

    def test_validate_entities_no_actors_raises(self, analyzer):
        with pytest.raises(ValueError, match="No actors"):
            analyzer._validate_entities({
                "actors": [], "trigger": "T", "steps": [{"step_id": "1", "actor": "HR", "description": "d"}],
                "decisions": [], "assumptions": []
            })

    def test_validate_entities_no_steps_raises(self, analyzer):
        with pytest.raises(ValueError, match="No process steps"):
            analyzer._validate_entities({
                "actors": ["HR"], "trigger": "T", "steps": [],
                "decisions": [], "assumptions": []
            })

    def test_strips_markdown_code_fences(self, analyzer):
        fenced = f"```json\n{VALID_LLM_RESPONSE}\n```"
        analyzer.llm_client.complete = Mock(return_value=fenced)
        result = analyzer.analyze(SAMPLE_TEXT)
        assert result["actors"] == ["HR Manager", "Vendor", "IT Team"]

    def test_rule_based_extraction_detects_actors(self, analyzer):
        text = "The HR Manager reviews applications. The IT Team provisions access."
        result = analyzer._extract_with_rules(text)
        actors_lower = [a.lower() for a in result["actors"]]
        assert any("manager" in a or "team" in a for a in actors_lower)

    def test_rule_based_extraction_detects_steps(self, analyzer):
        text = "HR Manager reviews the application. IT Team approves access."
        result = analyzer._extract_with_rules(text)
        assert len(result["steps"]) >= 1

    def test_rule_based_empty_text_returns_fallback_step(self, analyzer):
        result = analyzer._extract_with_rules("No action words here at all lorem ipsum.")
        # Should still return at least one step
        assert len(result["steps"]) >= 1
