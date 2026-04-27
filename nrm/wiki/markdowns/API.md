# API Development Standards

> **Audience:** AI agents and human developers  
> **Owner:** Engineering Leadership  
> **Last Updated:** 2026-02-22  
> **Version:** 1.0

---

## Purpose

This document defines standards for designing, building, securing, and documenting RESTful API endpoints at Seaboard Foods.

### Agent Usage Note

Agents generating API endpoints must follow these conventions for naming, organization, parameters, responses, and documentation. All generated API code must include Swagger/JSDoc annotations. Security requirements in [SECURITY.md](SECURITY.md) are mandatory for every endpoint.

---

## 1. Naming Conventions

### Use Nouns, Not Verbs

The HTTP verb itself (GET/POST/PUT/DELETE) explains the action. Endpoints should name the **resource**.

| ❌ Incorrect | ✅ Correct |
|-------------|-----------|
| `/api/getOrders` | `/api/orders` |
| `/api/createUser` | `/api/users` |

### Pluralize Collection Names

| ❌ Incorrect | ✅ Correct |
|-------------|-----------|
| `/api/order/123` | `/api/orders/123` |

### Multi-Word Endpoints

- Avoid multi-word endpoints when possible.
- When necessary, use **dashes** to separate words: `/api/order-lines`

### Variables and Attributes

- Use **camelCase** for all variables, objects, method names, and attributes (e.g., `companyNumber`, `warehouseCode`).
- Use **meaningful, readable names**.
- Avoid special characters.

---

## 2. API Organization

### Application-Specific vs. Pure CRUD

- **Separate** application-specific endpoints (containing business logic) from pure data CRUD endpoints.
- Pure CRUD endpoints must be reusable across applications.

### Nesting Endpoints

Nest related resources for clarity:

```
/api/articles/:articleId/comments     ← comments belong to an article
/api/articles/author                  ← filter by author
```

### Endpoint Depth

**Do not nest endpoints more than 3 levels deep** beyond the root API URL. Deeper nesting reduces readability.

### Folder Structure

See [ARCHITECTURE.md](ARCHITECTURE.md) §API Folder Structure for the module → feature → controller/service/model/routes pattern.

---

## 3. API Parameters

### Path vs. Query Parameters

- **Path parameters** identify a specific resource.
- **Query parameters** filter, sort, or paginate resources.

| Verb | URI |
|------|-----|
| `GET` | `/cars` |
| `GET` | `/cars/:id` |
| `POST` | `/cars` |
| `PUT` | `/cars/:id` |
| `DELETE` | `/cars/:id` |

Filtering and sorting:

| Verb | URI |
|------|-----|
| `GET` | `/cars?color=blue` |
| `GET` | `/cars?color=blue&order-by=model` |

---

## 4. API Responses

### Format Rules

- Response format **must** be JSON unless explicitly required otherwise.
- Always return an HTTP **status code**.
- Always return a **list** regardless of record count (even for single results).
- Use a **uniform format** for returning errors.
- **External/internal error details must be masked** in production APIs.
- API must return the response **only when the entire operation is complete** — never mid-process.

### Error Status Codes

| Range | Meaning | Example |
|-------|---------|---------|
| 100–199 | Informational | 102 — resource being processed |
| 200–299 | Success | 200 — OK |
| 300–399 | Redirection | 301 — moved permanently |
| 400–499 | Client error | 400 — bad request; 404 — not found |
| 500–599 | Server error | 500 — internal server error |

Reference: [MDN HTTP Status Codes](https://developer.mozilla.org/en-US/docs/Web/HTTP/Status)

### Filtering, Sorting & Pagination

- Apply filtering, sorting, and pagination to API responses where appropriate.
- For smaller result sets from filtered searches, client-side pagination is acceptable.
- For large datasets, use server-side pagination.

### Rate Limiting

API endpoints susceptible to high call volumes **must** implement rate limiting to prevent runaway processes that could impact databases and servers.

---

## 5. Versioning

- APIs use **URL-based versioning** at the root: `myapi.com/v1/...`
- The version corresponds to a version folder in the source code.
- When a **breaking change** is introduced:
  1. Replicate the API source code to a new version folder.
  2. Make the breaking change in the new version folder.
  3. Deploy both versions simultaneously: `myapi.com/v1/...` and `myapi.com/v2/...`
- Non-breaking changes can be made in the current version.

---

## 6. Caching

- Caching improves user experience, performance, and response time.
- Available caching solutions include **Redis**, **Memcached**, and others.
- Apply caching strategically to frequently-accessed, slow-changing data.

---

## 7. Security

All API security requirements are defined in [SECURITY.md](SECURITY.md). Key requirements:

| Control | Standard |
|---------|----------|
| Transport | TLS 1.2+; HTTP disabled |
| Authentication | OneLogin + JWT with IAM roles |
| Parameter validation | `express-validator` Validation Chain API |
| Parameter sanitization | `express-validator` Sanitization Chain API |
| SQL injection | Parameterized queries only |
| Output encoding | Encode user-controllable data |
| Secrets | Config Server / Security Vault |
| HTTP verb discipline | PUT never falls back to POST; sensitive GET params in headers |

---

## 8. API Documentation (Swagger / OpenAPI)

### Requirements

- **All API endpoints must be documented** with Swagger documentation.
- Include a **title and description** for each endpoint.
- Any time an endpoint is modified, **update the Swagger documentation**.
- Use [Swagger Editor](https://editor.swagger.io/) to write and validate OpenAPI definitions.
- Refer to the [OpenAPI Specification](https://swagger.io/specification/) for formatting.

### JSDoc Comment Examples

**GET endpoint:**

```javascript
/**
 * @swagger
 * /item-balance:
 *   get:
 *     description: Get item balance data or download as PDF/Excel
 *     produces:
 *       - application/json
 *     parameters:
 *       - name: company_number
 *         in: query
 *         required: false
 *         type: string
 *       - name: sortKey
 *         in: query
 *         required: false
 *         type: string
 *       - name: limit
 *         in: query
 *         required: false
 *         type: string
 *       - name: offset
 *         in: query
 *         required: false
 *         type: string
 *     responses:
 *       200:
 *         description: Successfully retrieved item balance
 *         schema:
 *           type: object
 *           properties:
 *             data:
 *               type: array
 *             count:
 *               type: number
 *       500:
 *         description: Error retrieving item balance
 */
```

**POST endpoint:**

```javascript
/**
 * @swagger
 * /inventory-adjustments:
 *   post:
 *     description: Update inventory adjustments
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: array
 *             items:
 *               type: object
 *               properties:
 *                 COMPANY_NUMBER:
 *                   type: string
 *                 ITEM_CODE:
 *                   type: string
 *                 WAREHOUSE_CODE:
 *                   type: string
 *     responses:
 *       200:
 *         description: OK
 */
```

Access Seaboard API documentation at `/dashboard/apis`.

---

## 9. Reusability

### Reusable Datasets

APIs returning datasets that may be shared across applications (e.g., farm master data) should return **all properties** of the dataset to maximize reusability.

### Shared Components

Maintain reusable components for cross-cutting concerns:

- Security validations
- Logging and email utilities
- Calculations (e.g., item balance)
- Formatter/conversion utilities (date, currency)

### Centralized Constants

Define frequently-used constants (email addresses, SMTP hosts, DB connection strings, external resource URIs) in a **common constants file** for centralized management.

---

## 10. Error Catalog

All APIs must use a consistent error response contract. This enables agents, frontend applications, and integration partners to handle errors programmatically.

### Uniform Error Response Format

```json
{
  "error": {
    "code": "VALIDATION_FAILED",
    "message": "One or more fields failed validation.",
    "details": [
      {
        "field": "warehouseCode",
        "reason": "Required field is missing."
      }
    ],
    "traceId": "abc-123-def-456"
  }
}
```

### Standard Error Codes

| HTTP Status | Error Code | When to Use |
|------------|------------|------------|
| 400 | `VALIDATION_FAILED` | Request body or query params fail validation |
| 400 | `INVALID_FORMAT` | Date, number, or enum value in wrong format |
| 400 | `MISSING_REQUIRED_FIELD` | A required field is absent |
| 401 | `UNAUTHORIZED` | No valid token / session expired |
| 403 | `FORBIDDEN` | Valid token but insufficient permissions |
| 404 | `RESOURCE_NOT_FOUND` | Requested entity does not exist |
| 409 | `CONFLICT` | Duplicate resource or state conflict (e.g., already processed) |
| 422 | `BUSINESS_RULE_VIOLATION` | Request is valid but violates a business rule |
| 429 | `RATE_LIMIT_EXCEEDED` | Too many requests — retry after cooldown |
| 500 | `INTERNAL_ERROR` | Unhandled server error (mask details in production) |
| 502 | `UPSTREAM_ERROR` | Dependent service (M3, AS400, etc.) returned an error |
| 503 | `SERVICE_UNAVAILABLE` | Service is temporarily down (maintenance, overload) |

### Rules

1. **Always include `traceId`** — this must match the log entry so support can trace the issue (see [CODING-STANDARDS.md](CODING-STANDARDS.md) §2 Logging).
2. **Never expose stack traces, SQL statements, or internal paths** in production error responses.
3. **Use `details` array** for field-level validation errors — one entry per failing field.
4. **Business rule violations** (422) should include a human-readable message explaining what rule was violated.
5. Error codes are **UPPER_SNAKE_CASE** strings — not numeric codes.
6. Agents generating API error handling must use codes from this catalog — do not invent new codes without human approval.

---

## Revision Log

| Date | Author | Description |
|------|--------|-------------|
| 2026-02-13 | Ryan Mitchell | Initial creation — consolidated from Innovation wiki |
| 2026-02-13 | Ryan Mitchell | Added §10 Error Catalog |
