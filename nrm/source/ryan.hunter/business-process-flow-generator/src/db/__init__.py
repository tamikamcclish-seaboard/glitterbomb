"""
Database module — SQLite persistence and audit logging.

Responsibilities:
1. Define SQLite schema (uploads, diagrams, audit_log tables)
2. Implement CRUD operations for all entities
3. Log all diagram generations with metadata
4. Enforce 90-day retention policy
5. Provide query interface for analysis
"""
