# SQL & Database Standards

> **Audience:** AI agents and human developers  
> **Owner:** Engineering Leadership  
> **Last Updated:** 2026-02-13  
> **Version:** 1.0

---

## Purpose

This document defines SQL query optimization standards, batch job conventions, and trigger usage guidelines. For EDW-specific naming and data architecture, see [EDW.md](EDW.md).

### Agent Usage Note

Agents generating SQL queries must follow these optimization rules. All generated queries must use parameterized statements (see [SECURITY.md](SECURITY.md) §SQL Parameterization). Agents must never generate `SELECT *` queries, correlated subqueries, or queries with leading wildcards unless explicitly requested and justified.

---

## 1. Query Optimization

### 1.1 SELECT Specific Fields

Never use `SELECT *`. Fetch only the columns you need.

```sql
-- ❌ Inefficient
SELECT * FROM PPA_COMPANY_ITEM;

-- ✅ Efficient
SELECT COMPANY_NBR, ITEM_CD, ITEM_DESC FROM PPA_COMPANY_ITEM;
```

### 1.2 Avoid DISTINCT

`SELECT DISTINCT` uses `GROUP BY` internally, which requires significant processing power. Instead, include a unique identifier or refine your query to avoid duplicates naturally.

```sql
-- ❌ Inefficient
SELECT DISTINCT COMPANY_NBR, ITEM_CD, ITEM_DESC FROM PPA_COMPANY_ITEM;

-- ✅ Efficient
SELECT COMPANY_ITEM_ID, COMPANY_NBR, ITEM_CD, ITEM_DESC FROM PPA_COMPANY_ITEM;
```

### 1.3 Indexing

- Allow effective use of **clustered and non-clustered indexes**.
- Use **covering indexes** for frequently executed queries.
- Be mindful that indexes consume disk space — non-clustered indexes are stored separately.
- Choose the right index type for your query pattern.

### 1.4 Use EXISTS() Over COUNT()

`EXISTS()` stops processing as soon as it finds the first match. `COUNT()` scans the entire table.

```sql
-- ❌ Inefficient
IF (SELECT COUNT(COMPANY_ITEM_ID) FROM PPA_COMPANY_ITEM WHERE ITEM_DESC LIKE 'Butt') > 0
PRINT 'YES';

-- ✅ Efficient
IF EXISTS(SELECT COMPANY_ITEM_ID FROM PPA_COMPANY_ITEM WHERE ITEM_DESC LIKE 'Butt')
PRINT 'YES';
```

### 1.5 Limit the Working Dataset

Filter data at the server, not the client. The less data transferred over the wire, the faster the results.

### 1.6 Use WHERE Instead of HAVING

`HAVING` filters rows **after** selection and grouping. `WHERE` filters **before**, so it's faster.

```sql
-- ❌ Inefficient
SELECT ci.COMPANY_ITEM_ID, ci.ITEM_CD
FROM PPA_COMPANY_ITEM ci
JOIN PPA_PRIMAL_LINE pl ON ci.PRIMAL_ID = pl.PRIMAL_ID
GROUP BY ci.COMPANY_ITEM_ID, ci.ITEM_CD
HAVING ci.CREATED_DT_TM BETWEEN '2024-01-01' AND '2024-06-01';

-- ✅ Efficient
SELECT ci.COMPANY_ITEM_ID, ci.ITEM_CD
FROM PPA_COMPANY_ITEM ci
JOIN PPA_PRIMAL_LINE pl ON ci.PRIMAL_ID = pl.PRIMAL_ID
WHERE ci.CREATED_DT_TM BETWEEN '2024-01-01' AND '2024-06-01'
GROUP BY ci.COMPANY_ITEM_ID, ci.ITEM_CD;
```

### 1.7 Avoid Correlated Subqueries

Correlated subqueries run row by row, severely impacting performance. Use JOINs instead.

```sql
-- ❌ Inefficient (correlated subquery)
SELECT ci.COMPANY_ITEM_ID, ci.ITEM_CD,
    (SELECT PRIMAL_ID FROM PPA_PRIMAL_ITEM WHERE PRIMAL_ITEM_ID = ci.PRIMAL_ID) AS cii
FROM PPA_COMPANY_ITEM ci;

-- ✅ Efficient (JOIN)
SELECT ci.COMPANY_ITEM_ID, ci.ITEM_CD
FROM PPA_COMPANY_ITEM ci
JOIN PPA_PRIMAL_LINE pl ON ci.PRIMAL_ID = pl.PRIMAL_ID;
```

### 1.8 Use Temp Tables Strategically

- Use temp tables to avoid redundant reads from large tables.
- When linking data from a table to a large table, stage a subset in a temp table first.
- Balance the overhead of creating the temp table against the savings from reduced reads.

### 1.9 Never Run Queries in a Loop

Use bulk operations instead of iterating with individual queries.

```sql
-- ❌ Inefficient (query in a loop)
for (int i = 0; i < 10; i++) {
    "INSERT INTO PPA_COMPANY_ITEM (X,Y,Z) VALUES (...)";
}

-- ✅ Efficient (bulk insert)
INSERT INTO PPA_COMPANY_ITEM (X,Y,Z) VALUES (1,2,3), (4,5,6), (7,8,9);
```

### 1.10 Wildcards at the End Only

Leading wildcards (`%M%`) prevent index usage and cause full table scans. Use trailing wildcards only.

```sql
-- ❌ Inefficient (leading wildcard)
SELECT STATE_DESC FROM STATE_MASTER WHERE COUNTRY_DESC LIKE '%M%';

-- ✅ Efficient (trailing wildcard)
SELECT STATE_DESC FROM STATE_MASTER WHERE COUNTRY_DESC LIKE 'M%';
```

For even better performance, use indexed expressions:

```sql
SELECT * FROM STATE_MASTER
WHERE LEFT(RTRIM(COUNTRY_DESC), 1) >= 'M' AND LEFT(RTRIM(COUNTRY_DESC), 1) < 'N';
```

### 1.11 Use LIMIT / TOP to Sample Results

Always test queries with `LIMIT` (or `TOP`) before running full queries against production-scale data.

```sql
SELECT STATE_CODE, STATE_DESCRIPTION FROM STATE_MASTER LIMIT 10;
```

### 1.12 Use INNER JOIN, Not WHERE-based Joins

WHERE-based joins create Cartesian products before filtering, which is exponentially more expensive.

```sql
-- ❌ Inefficient (Cartesian join)
SELECT ci.COMPANY_ITEM_ID, ci.ITEM_DESC, cie.ALLOCATION_METHOD
FROM COMPANY_ITEM ci, COMPANY_ITEM_EXT cie
WHERE ci.ITEM_CODE = cie.ITEM_CODE;

-- ✅ Efficient (INNER JOIN)
SELECT ci.COMPANY_ITEM_ID, ci.ITEM_DESC, cie.ALLOCATION_METHOD
FROM COMPANY_ITEM ci
INNER JOIN COMPANY_ITEM_EXT cie ON ci.ITEM_CODE = cie.ITEM_CODE;
```

---

## 2. Batch Jobs

### Definition

Batch jobs are predefined groups of processing actions submitted to the system with little or no user interaction. They run in the background, freeing users for other work.

### Use Cases

- Synchronizing data sets between business applications
- ETL operations (extracting, transforming, loading data)
- Processing large incoming datasets from APIs to legacy systems
- End-of-cycle processing (daily reports, monthly payroll)
- Inventory processing, data conversion, report generation

### When to Use

- Large volume data processing
- No user interaction required
- Processing can be scheduled or run on-demand
- Regularly scheduled operations (daily, weekly, monthly)

---

## 3. SQL Triggers

### Definition

Triggers specify SQL actions that execute automatically when a specific event (INSERT, UPDATE, DELETE) occurs on a table. They run within the transaction scope and can execute before or after the triggering event.

### Use Cases

| Use Case | Description |
|----------|-------------|
| **Business rules** | Enforce rules at the database level (e.g., price ≥ cost + 10%) |
| **Automation** | Automatically log data, update aggregation tables, populate notification tables |
| **Audit trails** | Track changes in a separate audit table |
| **Data validation** | Validate data before insert/update/delete |
| **Referential integrity** | Ensure foreign keys are maintained in related tables |

### When to Use

- Actions must happen **immediately** when data changes.
- You need to track frequency and timing of changes to a frequently-modified table.
- Automated reactions to specific database events.

---

## 4. Batch Jobs vs. Triggers — Decision Guide

| Question | Batch Job | Trigger |
|----------|-----------|---------|
| Processing volume? | Large datasets | Individual row events |
| User interaction? | None required | None required |
| Timing? | Scheduled or on-demand | Immediate (event-driven) |
| Scope? | Cross-table, cross-system | Single table events |
| Examples | Inventory processing, reports, data conversion | Audit logging, business rule enforcement, data validation |

---

## Revision Log

| Date | Author | Description |
|------|--------|-------------|
| 2026-02-13 | Ryan Mitchell | Initial creation — consolidated from Innovation wiki |
