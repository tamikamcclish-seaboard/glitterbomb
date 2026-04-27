# Changelog

All notable changes to this project will be documented in this file.

## [0.1.0] - 2026-03-30

### Added

- Initial project scaffold (Azure Simple: React + Node.js + SQLite)
- OneLogin OIDC authentication
- Polaris access request form with email submission to IT Service Desk
- Security group administration page (CRUD groups + approvers)
- 19 initial security groups seeded
- Environment-aware email routing (prod → ServiceDesk, non-prod → user email)
- Request history persistence in SQLite
- Swagger API documentation at /api/docs
- Structured logging with correlation IDs
