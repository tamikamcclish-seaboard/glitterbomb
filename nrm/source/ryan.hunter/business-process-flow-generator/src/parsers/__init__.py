"""
Parsers module — Document type detection and text extraction.

Supports DOCX, XLSX, PDF, and TXT file formats. Each parser is responsible for:
1. Detecting file type (by extension and content signature)
2. Extracting clean, readable text
3. Handling encoding issues gracefully
4. Reporting parse errors with actionable messages
"""
