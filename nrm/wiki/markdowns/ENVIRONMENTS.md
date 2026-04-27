# Environments & Configuration Standards

> **Audience:** AI agents and human developers  
> **Owner:** Engineering Leadership  
> **Last Updated:** 2026-02-13  
> **Version:** 1.0

---

## Purpose

This document defines how applications manage environment-specific configuration, secrets, feature flags, and connection strings across Seaboard Foods' deployment environments. It ensures consistent, secure, and predictable behavior as code moves through DEV → TST → STG → PRD.

### Agent Usage Note

Agents must reference this document when generating code that reads configuration, connects to databases, calls external services, or handles environment-specific behavior. Agents must never hardcode environment-specific values — all configuration must follow the hierarchy defined below.

---

## 1. Environment Overview

| Environment | Abbreviation | Purpose | Data |
|-------------|-------------|---------|------|
| **Development** | DEV | Active development, integration testing | Synthetic or sanitized data |
| **Test** | TST | QA, UAT, integration verification | Production-like data (anonymized where PII exists) |
| **Staging** | STG | Pre-production validation | Mirror of production data (anonymized) |
| **Production** | PRD | Live business operations | Real production data |

### Environment Parity

- TST and STG environments should mirror PRD as closely as possible in architecture, middleware, and database schema.
- Differences between environments must be documented in the TDD deployment methodology section.
- Data refreshes from PRD to lower environments must anonymize PII (see [SECURITY.md](SECURITY.md) §7 Data Classification).

### Polaris Environments

Polaris uses its own enrollment-based environment model. While the naming and promotion concepts align with the standard DEV → TST → STG → PRD flow, Polaris environments are managed within the platform rather than through Azure DevOps pipelines.

| Polaris Environment | Equivalent | Purpose |
|---------------------|-----------|---------|
| Development enrollment | DEV | Building and testing ontology objects, pipelines, and applications |
| Staging enrollment | TST / STG | Validation with production-like data; UAT |
| Production enrollment | PRD | Live operational use |

**Rules for Polaris environments:**

1. Polaris promotion follows the same **one-direction** rule: Development → Staging → Production.
2. SOX-relevant Polaris artifacts require the same **SOX data owner approval** as traditional deployments.
3. Data permissions (Markings and Projects) must be configured per enrollment to enforce least-privilege access.
4. Environment-specific configurations within Polaris (connection sources, credentials, scheduling) must be managed through the platform's built-in configuration tools — not external config files.
5. Polaris environment promotion must be documented in the TDD deployment methodology alongside any traditional deployments (see [REQUIREMENTS-AND-DESIGN.md](REQUIREMENTS-AND-DESIGN.md) §3.3).

---

## 2. Configuration Hierarchy

Configuration is resolved in the following order (highest priority first):

```
1. Environment variables  (highest — overrides everything)
2. Config Server / Vault   (centralized, environment-specific)
3. Environment config file (e.g., .env.production, appsettings.Production.json)
4. Default config file     (e.g., .env, appsettings.json)
5. Application defaults    (lowest — hardcoded fallbacks for non-sensitive values only)
```

### Rules

- **Secrets** (passwords, tokens, API keys) must come from the **Config Server / Security Vault** or **environment variables** — never from config files committed to source control.
- **Non-secret, environment-varying values** (URLs, feature flags, log levels) should use environment-specific config files or environment variables.
- **Universal constants** (app name, pagination defaults, static labels) may be defined in code-level constants files.

---

## 3. Environment Variable Standards

### Naming Convention

```
<APP>_<CATEGORY>_<NAME>
```

| Segment | Rules | Examples |
|---------|-------|---------|
| `<APP>` | ALL_CAPS, abbreviated app name | `FEEDORDER`, `GEOFENCER`, `WIM` |
| `<CATEGORY>` | Functional grouping | `DB`, `API`, `AUTH`, `CACHE`, `SMTP`, `FEATURE` |
| `<NAME>` | Descriptive, ALL_CAPS, underscores | `HOST`, `PORT`, `CONNECTION_STRING`, `ENABLED` |

### Examples

```bash
# Database
FEEDORDER_DB_HOST=sql-dev-01.seaboardfoods.com
FEEDORDER_DB_PORT=1433
FEEDORDER_DB_NAME=FeedOrderDev

# API dependencies
FEEDORDER_API_M3_BASE_URL=https://m3-dev.seaboardfoods.com/api
FEEDORDER_API_TIMEOUT_MS=30000

# Authentication
FEEDORDER_AUTH_ONELOGIN_CLIENT_ID=abc123
FEEDORDER_AUTH_JWT_SECRET=<from vault>

# Feature flags
FEEDORDER_FEATURE_EMERGENCY_DELIVERY=true
FEEDORDER_FEATURE_NEW_DASHBOARD=false

# Logging
FEEDORDER_LOG_LEVEL=DEBUG
```

### Rules

- Use `ALL_CAPS` with underscores for all environment variables.
- Prefix with the application name to avoid collisions in shared environments.
- Boolean values use `true` / `false` (lowercase string).
- Numeric values are stored as strings and parsed by the application.
- Never use spaces or special characters in values unless absolutely necessary.

---

## 4. Secrets Management

### Approved Secret Stores

| Store | Use Case |
|-------|----------|
| **Azure DevOps Variable Groups** (linked to vault) | Pipeline secrets (deploy credentials, service connections) |
| **Config Server** | Application runtime secrets (DB passwords, API keys) |
| **Security Vault** | High-sensitivity secrets (encryption keys, SOX system credentials) |

### Rules

1. **Never commit secrets to source control** — not in code, config files, `.env` files, or comments.
2. **Never paste secrets into AI prompts** (see [AI-AND-AGENTS.md](AI-AND-AGENTS.md) §2.4).
3. `.env` files must be listed in `.gitignore` — no exceptions.
4. Use `.env.example` or `.env.template` files (with placeholder values only) to document required variables.
5. Rotate secrets on a regular schedule defined by Information Security.
6. Log access to secrets for audit purposes (SOX-relevant systems require this).

### .gitignore Requirements

Every repository must include at minimum:

```gitignore
# Environment files with secrets
.env
.env.local
.env.*.local

# IDE and OS
.vscode/settings.json
.idea/
*.suo
*.user
Thumbs.db
.DS_Store

# Dependencies
node_modules/
packages/

# Build output
dist/
build/
bin/
obj/
```

---

## 5. Configuration File Patterns

### Node.js / Express

Use `dotenv` for local development and environment variables in deployed environments:

```
project-root/
├── .env                  # Local dev only (gitignored)
├── .env.example          # Template with placeholder values (committed)
├── src/
│   └── config/
│       ├── index.ts      # Centralized config loader
│       └── database.ts   # DB-specific config
```

**Config loader pattern:**

```typescript
// src/config/index.ts
import dotenv from 'dotenv';

dotenv.config(); // Only loads .env in local dev; no-op if env vars already set

export const config = {
  port: parseInt(process.env.FEEDORDER_API_PORT || '3000', 10),
  db: {
    host: process.env.FEEDORDER_DB_HOST || 'localhost',
    port: parseInt(process.env.FEEDORDER_DB_PORT || '1433', 10),
    name: process.env.FEEDORDER_DB_NAME || 'FeedOrderDev',
    // Never provide a default for secrets — fail fast if missing
    password: process.env.FEEDORDER_DB_PASSWORD
      ?? (() => { throw new Error('FEEDORDER_DB_PASSWORD is required'); })(),
  },
  logLevel: process.env.FEEDORDER_LOG_LEVEL || 'INFO',
};
```

### .NET / C#

Use the built-in configuration hierarchy:

```
project-root/
├── appsettings.json                # Defaults (committed)
├── appsettings.Development.json    # Dev overrides (committed, no secrets)
├── appsettings.Production.json     # Prod overrides (deploy-time generated, not committed)
```

**Configuration binding:**

```csharp
// Program.cs or Startup.cs
builder.Configuration
    .AddJsonFile("appsettings.json", optional: false)
    .AddJsonFile($"appsettings.{builder.Environment.EnvironmentName}.json", optional: true)
    .AddEnvironmentVariables();
```

Secrets in .NET use **User Secrets** (local dev) and **environment variables** or **vault** (deployed).

---

## 6. Feature Flags

### Purpose

Feature flags allow toggling functionality without code deployments. Use them for:
- Gradual rollouts of new features
- A/B testing
- Kill switches for unstable features
- Environment-specific behavior without code branching

### Naming Convention

```
FEEDORDER_FEATURE_<FEATURE_NAME>=true|false
```

### Rules

1. Feature flags are **environment variables** or **config server values** — never hardcoded booleans.
2. All feature flags must have a **default value** (usually `false` for new features).
3. Feature flags must be **documented** — what they control, who owns them, and when they should be removed.
4. Remove feature flags after the feature is fully rolled out and stable (no flag debt).
5. Agents generating code behind a feature flag must include the flag check **and** the fallback behavior.

### Implementation Pattern

```typescript
// Feature flag check
const isEmergencyDeliveryEnabled =
  process.env.FEEDORDER_FEATURE_EMERGENCY_DELIVERY === 'true';

if (isEmergencyDeliveryEnabled) {
  // New behavior
  await processEmergencyDelivery(order);
} else {
  // Existing behavior (fallback)
  await processStandardDelivery(order);
}
```

---

## 7. Connection String Management

### Database Connection Strings

Connection strings must follow these rules:

1. **Assemble from individual components** (host, port, name, user, password) — don't store full connection strings as single values when possible.
2. If a full connection string is required (e.g., legacy systems), it must come from the **Config Server / Vault**, never source control.
3. Each environment has its own connection string — never share database credentials across environments.
4. Use **read-only credentials** where the application only needs SELECT access.

### External System Connection References

| System | Connection Managed By |
|--------|----------------------|
| SQL Server | Config Server / Vault |
| IBM DB2 (AS400) | ODBC DSN + Vault credentials |
| Informatica | Informatica Connection Manager |
| M3 / MEC / ION | Infor configuration |
| OpenText (EDI) | OpenText Connection Manager |
| OneLogin | OneLogin admin console + Vault for client secrets |
| Polaris | Platform-managed connections per enrollment; credentials provisioned within Polaris admin |

---

## 8. Configuration Validation

Applications must validate required configuration at startup and **fail fast** with a clear error message if critical values are missing.

```typescript
// Validate required config on startup
const requiredVars = [
  'FEEDORDER_DB_HOST',
  'FEEDORDER_DB_PASSWORD',
  'FEEDORDER_AUTH_ONELOGIN_CLIENT_ID',
];

const missing = requiredVars.filter(v => !process.env[v]);
if (missing.length > 0) {
  throw new Error(`Missing required environment variables: ${missing.join(', ')}`);
}
```

### Rules

- **Fail at startup**, not at first use. A missing DB password should crash the app immediately, not when the first query runs.
- Log which configuration sources were loaded (but never log secret values).
- Include environment name in startup logs: `"Starting FeedOrderAPI in DEV environment"`.

---

## Quick Reference

| Question | Answer |
|----------|--------|
| Where do secrets go? | Config Server / Security Vault — never source control |
| Can I commit `.env` files? | No — `.gitignore` only; commit `.env.example` with placeholders |
| What's the env var naming pattern? | `<APP>_<CATEGORY>_<NAME>` in ALL_CAPS |
| Can I hardcode a DB connection string? | No — assemble from config components or Vault |
| What if a required config is missing? | Fail fast at startup with a clear error message |
| How do I handle feature flags? | Environment variables with `true`/`false`; default to `false` for new features |
| Can agents generate config values? | No — agents generate the config loader pattern; humans supply actual values |

---

## Revision Log

| Date | Author | Description |
|------|--------|-------------|
| 2026-02-13 | Ryan Mitchell | Initial creation — new document for agentic pipeline |
| 2026-02-17 | Ryan Mitchell | Added Polaris environment model and connection reference |
