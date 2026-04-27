"""
Business Process Flow Generator.

Transform unstructured business documents into executable process flow diagrams
ready for Microsoft Visio.

This is a Phase 1 MVP Python CLI tool that supports three input pathways:
- Document upload (DOCX, XLSX, PDF, TXT)
- Text paste (meeting notes, descriptions)
- Natural language chat description

The system analyzes input via LLM to extract actors, steps, and decision points,
then generates Visio-compatible .vdx diagrams and maintains a local SQLite
audit trail.

Package structure:
    - cli: Command-line interface entry point
    - parsers: Document type detection and text extraction
    - analyzer: LLM-driven entity recognition
    - diagram: In-memory flow representation and validation
    - export: Visio .vdx file generation
    - db: SQLite persistence and audit logging
    - utils: Configuration, logging, exception definitions
"""

__version__ = "0.1.0"
__author__ = "Seaboard Foods AI Team"
__license__ = "Proprietary"
