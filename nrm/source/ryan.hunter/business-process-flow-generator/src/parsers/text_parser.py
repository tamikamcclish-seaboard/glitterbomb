"""
Text parser utilities — Plain text parsing and cleaning.

Provides utilities for:
1. Normalizing whitespace and line breaks
2. Detecting natural language text vs. structured data
3. Splitting text into sentences or paragraphs
4. Character encoding detection and repair
"""

import re
import logging

logger = logging.getLogger(__name__)


class TextParser:
    """
    Utilities for parsing and cleaning natural language text.
    """

    @staticmethod
    def clean_text(text: str, max_length: int = None) -> str:
        """
        Clean and normalize text for LLM processing.
        - Remove extra whitespace
        - Normalize line breaks
        - Optionally truncate
        """
        text = re.sub(r'[ \t]+', ' ', text)  # collapse horizontal whitespace
        text = re.sub(r'\n\s*\n', '\n\n', text)  # normalize paragraph breaks
        text = text.strip()

        if max_length and len(text) > max_length:
            text = text[:max_length]
            last_period = text.rfind('.')
            if last_period > max_length * 0.8:
                text = text[:last_period + 1]

        return text

    @staticmethod
    def extract_sentences(text: str) -> list[str]:
        """Split text into sentences (basic heuristic)."""
        sentences = re.split(r'(?<=[.!?])\s+', text)
        return [s.strip() for s in sentences if s.strip()]

    @staticmethod
    def extract_keywords(text: str, keyword_list: list[str]) -> list[str]:
        """Find keywords in text (case-insensitive, whole-word match)."""
        text_lower = text.lower()
        found = {
            kw
            for kw in keyword_list
            if re.search(r'\b' + re.escape(kw.lower()) + r'\b', text_lower)
        }
        return list(found)


# ---------------------------------------------------------------------------
# Legacy module-level helpers (preserved for backward compatibility)
# ---------------------------------------------------------------------------

def normalize_text(text: str) -> str:
    """
    Normalize text by removing extra whitespace and fixing encoding.

    Args:
        text: Raw text to normalize

    Returns:
        Cleaned and normalized text
    """
    return TextParser.clean_text(text)


def split_paragraphs(text: str) -> list[str]:
    """
    Split text into logical paragraphs.

    Args:
        text: Input text

    Returns:
        List of paragraph strings
    """
    paragraphs = re.split(r'\n{2,}', text)
    return [p.strip() for p in paragraphs if p.strip()]


def detect_encoding(file_path: str) -> str:
    """
    Detect file encoding by attempting UTF-8 then falling back to latin-1.

    Args:
        file_path: Path to file

    Returns:
        Detected encoding string ('utf-8' or 'latin-1')
    """
    try:
        with open(file_path, 'r', encoding='utf-8') as f:
            f.read()
        return 'utf-8'
    except UnicodeDecodeError:
        return 'latin-1'
