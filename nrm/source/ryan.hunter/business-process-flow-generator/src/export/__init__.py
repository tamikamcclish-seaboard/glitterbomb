"""
Export module — Visio .vdx file generation.

Responsibilities:
1. Convert DiagramModel into lxml-compatible XML
2. Generate valid Visio 2013+ XML structure
3. Add shapes, connectors, and swimlanes
4. Write .vdx bytes to file or return in-memory
5. Validate generated .vdx against Visio schema (Phase 2)
"""
