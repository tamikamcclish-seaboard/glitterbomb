# Coding Standards

> **Audience:** AI agents and human developers  
> **Owner:** Engineering Leadership  
> **Last Updated:** 2026-02-13  
> **Version:** 1.0

---

## Purpose

This document defines general development standards that apply regardless of language, framework, or platform. It covers commits, logging, error handling, modern JavaScript practices, and transaction management.

### Agent Usage Note

Agents must follow these standards when generating any application code. Commit messages, logging patterns, and error handling must conform to the conventions below. When in doubt, agents should favor readability and explainability — all generated code must be maintainable and understandable by human reviewers.

---

## 1. Commits

Commit messages **must** follow the [Conventional Commits](https://www.conventionalcommits.org/) standard.

### Format

```
<type>[optional scope]: <description>

[optional body]

[optional footer(s)]
```

### Types

| Type | When to Use |
|------|------------|
| `feat` | New feature |
| `fix` | Bug fix |
| `docs` | Documentation only |
| `style` | Formatting, whitespace (no logic change) |
| `refactor` | Code restructuring (no feature or fix) |
| `test` | Adding or updating tests |
| `chore` | Build, tooling, or dependency changes |

### Rules

- Keep commits **small and reviewable** — no large, bulk commits.
- AI tools may suggest commit messages, but developers **must** edit, shorten, and approve final text.
- Commented-out code **must not** be committed — delete it.

---

## 2. Logging

### 2.1 Core Log Information

Every log entry must include at minimum:

| Item | Purpose |
|------|---------|
| Username or ID | Identify the user |
| Date/Time timestamp | When the event occurred (use **UTC**) |
| Client IP address | Location/device identification |
| Log ID | Unique identifier displayed to user for support reference |
| Log Level | One of the six standard levels |
| Stack trace | Error detail (for error-level entries) |
| HTTP status code | Specific error type |

### 2.2 Log Levels

| Level | When to Use |
|-------|------------|
| **FATAL** | Application cannot run (e.g., no disk space, missing config, network loss) |
| **ERROR** | Application error that prevents further processing |
| **WARN** | Something unexpected happened but processing continues |
| **INFO** | Informational events (e.g., user authenticated, job started/completed) |
| **DEBUG** | Diagnostic information for troubleshooting |
| **TRACE** | Fine-grained debugging; full visibility into application behavior |

### 2.3 Error Logging

- All errors **must** generate a log entry.
- Uncaught exceptions **must** be caught and logged.
- Every code block should include error handling.
- Database errors must log the SQL statement and the value that caused the error, along with the component/method details.

### 2.4 Info Logging

- Each job or API should have adequate info logs for production troubleshooting.
- Include process start/end logs with a unique identifier.
- Log key information/values mid-process with unique identifiers for traceability (e.g., in Datadog).

### 2.5 Debug and Trace Logging

- May be included in source code but must be organized and minimal.
- Do not allow debug/trace statements to clutter the codebase.

### 2.6 Production Log Configuration

- **DEBUG and TRACE logs must be disabled in production.**
- Only INFO, WARN, ERROR, and FATAL should be generated in production environments.

### 2.7 PII and Sensitive Information

- **Never** log personally identifiable information (PII) or sensitive data.
- Mask or redact any sensitive fields before logging.

### 2.8 Log Retention

- Follow organizational log retention policies.
- SOX-related logging follows the guidelines in [SECURITY.md](SECURITY.md) §SOX Compliance.

---

## 3. Exception Handling

- Develop and use an **application exception handler** for consistent error management.
- Exceptions should provide adequate information about the issue:
  - SQL errors must include the query and the value that caused the failure.
  - Include the component/method name in the error context.
- Never swallow exceptions silently.
- Use error boundaries in UI applications (see [REACT.md](REACT.md) §Error Handling).

---

## 4. Transaction Management

- All application functionality involving multiple dependent database operations **must** use transaction management.
- Transactions ensure data integrity by rolling back all operations if any step fails.
- Always wrap related CRUD operations in a transaction scope.

---

## 5. Modern JavaScript (ES6+)

When writing JavaScript or TypeScript, use modern language features:

| Practice | Standard |
|----------|----------|
| Variable declarations | Use `let` (block-scoped) instead of `var`; use `const` for values that won't change |
| Spread operator | Use `...` where it simplifies code |
| Destructuring | Use destructuring for objects and arrays |
| Arrow functions | Prefer arrow functions where possible |
| Optional chaining | Use `?.` instead of explicit null checks |
| Nullish coalescing | Use `??` instead of explicit null comparisons |
| Template literals | Use backtick strings for interpolation |

---

## 6. Data Processing

### 6.1 Bulk SQL Operations

- **Avoid frequent individual CRUD operations** when dealing with large data volumes.
- Use **Prepared Statements with batch execution** (e.g., `executeBatch`) instead.
- When multiple `SELECT` operations are needed, try to fetch all data in a single query and perform validations server-side.
- **Chunk large datasets** to manage database transaction logs effectively. Discuss chunk size with the DBA.
- Always maintain **transaction management** for multiple dependent DB operations.

### 6.2 Direct SQL for Simple Status Updates

When records don't need application-level processing (e.g., simple status flag updates), use direct SQL instead of fetching records into application code:

```sql
-- Instead of fetching records, iterating, and updating individually:
UPDATE WIM_PFS_INV_ADJUSTMENT
SET PFS_PROCESS_STATUS = 1
WHERE PFS_TRANSACTION_TYPE IN ('F01', 'F02', 'S01', 'S02', 'S03', 'S04', 'S05');
```

This reduces data transfer, processing overhead, and application complexity.

---

## 7. Code Cleanliness

| Rule | Detail |
|------|--------|
| No DRY violations | Extract shared logic into utility files/functions |
| No unnecessary comments | Comments should explain *why*, not *what* |
| No commented-out code | Delete it; version control has the history |
| Methods fit on screen | Refactor methods longer than one screen |
| Minimal nesting | ≤ 2 levels of nesting; refactor deeper blocks |
| Clean imports | Use `index.ts` barrel files to reduce redundant import paths |

---

## Revision Log

| Date | Author | Description |
|------|--------|-------------|
| 2026-02-13 | Ryan Mitchell | Initial creation — consolidated from Innovation wiki |
