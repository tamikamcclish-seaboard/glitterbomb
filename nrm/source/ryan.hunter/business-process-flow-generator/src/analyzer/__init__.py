"""
Analyzer module — LLM-driven entity extraction and text analysis.

Responsibilities:
1. Translate raw text into LLM prompts
2. Call Claude API or Azure OpenAI for entity extraction
3. Parse LLM responses into structured entities
4. Handle token limits and retry logic
5. Cache results for duplicate inputs (Phase 2)
"""
