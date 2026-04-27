# AID Quarterly Metrics Generator — Security Audit Report

> **Auditor:** 🛡️ Auditor
> **Date:** 2026-04-15
> **Project:** AID Quarterly Metrics Generator
> **Classification:** Python CLI Tool (local execution, no network exposure)
> **PLATFORM.md AI/GenAI:** No
> **Status:** ✅ **PASS**

---

## Summary

| Metric | Count |
|--------|-------|
| **Total Findings** | 2 |
| **Critical** | 0 |
| **High** | 0 |
| **Medium** | 0 |
| **Low** | 1 |
| **Informational** | 1 |

**Verdict:** ✅ **PASS** — No Critical or High findings. Cleared for release.

---

## OWASP Top 10 for Web Applications (2021)

> **Context:** This is a local CLI tool with no web server, no API, no database,
> no authentication, and no network exposure. Most OWASP categories are
> structurally inapplicable. Each category is assessed below with rationale.

| # | Category | Status | Evidence |
|---|----------|--------|----------|
| **A01** | Broken Access Control | ✅ N/A | No authentication, authorization, or network endpoints. File paths are operator-controlled via `config.yaml`, not from untrusted input. `os.path.join()` used for all path construction. |
| **A02** | Cryptographic Failures | ✅ N/A | No secrets, no encryption, no TLS, no sensitive data transmission. No credentials stored anywhere. |
| **A03** | Injection | ✅ Pass | No SQL, no database, no `eval()`, no `exec()`, no `subprocess`, no `os.system()`, no dynamic imports. `yaml.safe_load()` used for YAML parsing (safe against arbitrary code execution). Excel data read as values only (`values_only=True`) and rendered as text/numbers into PowerPoint — never executed. |
| **A04** | Insecure Design | ✅ N/A | No complex security-critical design. Simple read-transform-write pipeline. Config validation is thorough (`validate_config()` checks types, required fields, date ordering, enum values). |
| **A05** | Security Misconfiguration | ✅ N/A | No server, no debug mode, no security headers applicable. Error messages print file paths to stderr — expected and appropriate for a CLI tool operated by the same user. |
| **A06** | Vulnerable & Outdated Components | ✅ Pass | All direct and transitive dependencies are at current stable versions (see Dependency Analysis below). No known Critical/High CVEs identified. Snyk CLI unavailable — manual assessment performed. |
| **A07** | Identification & Auth Failures | ✅ N/A | No authentication mechanism. No credentials. No sessions. No tokens. Local CLI tool. |
| **A08** | Software & Data Integrity | ⚠️ Low | `requirements.txt` uses `>=` minimum constraints without pinned versions or a lock file. Low risk for a local CLI tool installed manually by the operator. See Finding F-01. |
| **A09** | Security Logging & Monitoring | ✅ N/A | No server, no security events to log. Print statements to stdout/stderr are appropriate for CLI diagnostic output. |
| **A10** | Server-Side Request Forgery | ✅ N/A | No network requests of any kind. No HTTP client. No URL handling. |

---

## OWASP LLM Top 10 (2025)

**N/A** — `PLATFORM.md` confirms `AI/GenAI Application: No`. Skipped entirely.

---

## Dependency Analysis

### Direct Dependencies

| Package | Required | Installed | Latest Stable | Known CVEs | Status |
|---------|----------|-----------|---------------|------------|--------|
| openpyxl | >=3.1.0 | 3.1.5 | 3.1.5 | None known | ✅ |
| python-pptx | >=0.6.21 | 1.0.2 | 1.0.2 | None known | ✅ |
| PyYAML | >=6.0 | 6.0.3 | 6.0.3 | None known | ✅ |
| pytest | >=7.0 | (dev only) | — | N/A (not shipped) | ✅ |

### Key Transitive Dependencies

| Package | Installed | Pulled By | Known CVEs | Status |
|---------|-----------|-----------|------------|--------|
| lxml | 6.0.2 | python-pptx | None known at 6.0.2 | ✅ |
| Pillow | 12.2.0 | python-pptx | None known at 12.2.0 | ✅ |
| et-xmlfile | 2.0.0 | openpyxl | None known | ✅ |

### Snyk Scan Results

| Scan | Result |
|------|--------|
| `snyk test` | ⚠️ **Not available** — Snyk CLI not installed on this workstation |
| `snyk code test` | ⚠️ **Not available** — Snyk CLI not installed on this workstation |

> **Note:** Formal Snyk scans could not be executed. The dependency assessment above
> is based on manual version verification against known CVE databases. All packages
> are at their latest stable releases as of 2026-04-15. **Recommendation:** Install
> Snyk CLI (`npm install -g snyk`) for future audits to provide automated scanning.

---

## Security-Relevant Code Patterns Validated

| Pattern | File(s) | Result | Evidence |
|---------|---------|--------|----------|
| Safe YAML parsing | `config.py:14` | ✅ | Uses `yaml.safe_load()` — prevents arbitrary object deserialization |
| No dynamic code execution | All `.py` files | ✅ | No `eval()`, `exec()`, `subprocess`, `os.system()`, or `__import__()` found |
| No hardcoded secrets | All files | ✅ | No passwords, API keys, tokens, or credentials in source |
| Graceful file error handling | `data_loader.py`, `config.py` | ✅ | `FileNotFoundError` and `PermissionError` caught with user-friendly messages |
| Safe path construction | `generate_metrics_ppt.py`, `data_loader.py` | ✅ | All paths use `os.path.join()`; paths derived from operator-controlled config |
| Output write safety | `generate_metrics_ppt.py:117-122` | ✅ | `PermissionError` on primary output falls back to alternative path |
| Excel data handling | `data_loader.py` | ✅ | `values_only=True` — reads cell values, not formulas. Data rendered as text/numbers, never executed |
| Config validation | `config.py` | ✅ | Comprehensive validation: required fields, type checks, date format/ordering, enum constraints |

---

## Findings

### F-01 — Unpinned Dependency Versions (Low)

| Attribute | Value |
|-----------|-------|
| **Severity** | Low |
| **Category** | A08 — Software & Data Integrity |
| **Location** | `requirements.txt` |
| **Description** | Dependencies use `>=` minimum version constraints (e.g., `openpyxl>=3.1.0`) without pinned versions or a lock file. A future `pip install` could pull a newer version with breaking changes or, in a supply chain attack scenario, a compromised release. |
| **Risk** | Very low for this project — local CLI tool, manually installed by a trusted operator, no CI/CD pipeline. |
| **Recommendation** | Consider pinning exact versions (e.g., `openpyxl==3.1.5`) or generating a `requirements.lock` via `pip-compile` for reproducible installs. Non-blocking. |
| **Status** | Open — non-blocking |

### F-02 — Snyk CLI Not Available (Informational)

| Attribute | Value |
|-----------|-------|
| **Severity** | Informational |
| **Category** | A06 — Vulnerable & Outdated Components |
| **Location** | Workstation environment |
| **Description** | Snyk CLI is not installed, preventing automated vulnerability scanning of dependencies and source code. Manual version assessment was performed instead. |
| **Risk** | No immediate risk — all dependencies are at latest stable versions. Risk is that future dependency updates may not be automatically scanned. |
| **Recommendation** | Install Snyk CLI (`npm install -g snyk`) for formal automated scanning in future audits. |
| **Status** | Open — informational |

---

## Auditor Sign-Off

| Item | Status |
|------|--------|
| OWASP Web Top 10 validated | ✅ 10/10 assessed |
| OWASP LLM Top 10 | N/A (not AI/GenAI) |
| Snyk dependency scan | ⚠️ Manual (CLI unavailable) |
| Snyk code scan | ⚠️ Manual (CLI unavailable) |
| Critical findings | 0 |
| High findings | 0 |
| Medium findings | 0 |
| Low findings | 1 (non-blocking) |
| Informational findings | 1 |

**✅ PASS — Cleared for release.**

No Critical or High vulnerabilities detected. The codebase demonstrates good security
practices for a CLI tool: safe YAML parsing, graceful error handling, no dynamic code
execution, no hardcoded secrets, and current dependency versions.

---

*🛡️ Auditor — 2026-04-15*
