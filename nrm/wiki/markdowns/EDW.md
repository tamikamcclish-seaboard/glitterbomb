# Enterprise Data Warehouse (EDW) Standards

> **Audience:** AI agents and human developers  
> **Owner:** Data Architecture Team  
> **Last Updated:** 2026-02-13  
> **Version:** 1.0

---

## Purpose

This document consolidates EDW naming conventions, schema mapping guidance, Data Architect checklists, and EDW-specific testing procedures. For general SQL optimization, see [SQL-AND-DATABASE.md](SQL-AND-DATABASE.md).

### Agent Usage Note

Agents generating DDL, ETL logic, or data models must follow these naming conventions and column ordering standards exactly. Agents must use ER/Studio naming patterns and must never create objects that duplicate existing non-obsolete artifacts. When in doubt about schema classification (especially SOX), agents must escalate to a human reviewer.

---

## 1. Stage Table Conventions

### Naming Patterns

| Source Type | Pattern | Example |
|------------|---------|---------|
| Standard source system | `SourceSystem_Stage` | `M3_Stage` |
| AS400 (include library) | `TableName_Library` | `OPBGWKP_DPMFLIB` |
| JDE (include instance) | `TableName_InstanceShortName` | `F0902_Foods`, `F0902_Corp` |
| Decentralized source | `SourceSystem_CompanyAbbrev_Location_Stage` | `Carlisle_SBF_Guymon_Stage` |
| Excel/flat file (no source system) | `Misc_Stage` | `Misc_Stage` |

### Rules

- Column names and data types must **mirror the source** as closely as possible (except where SQL Server limitations apply).
- ETL/Helper views must be created in the **Staging schema** of the source stage database.

---

## 2. Reporting Table Conventions

### Star Schema

- Tables must be modeled as a **star schema** whenever possible.
- Use **snowflake schema** only when required.
- Conversion logic belongs in **ETL**, not in the reporting layer.
- Use **underscore-segmented, mixed case** naming (e.g., `F_Invoice_Line`).

### Table Prefixes

| Table Type | Prefix | Description |
|-----------|--------|-------------|
| Dimension | `D_` | Descriptive data for filtering/grouping |
| Fact | `F_` | Measurable business events |
| Hierarchy | `H_` | Hierarchical relationships |
| Bridge | `B_` | Many-to-many resolution |
| View | `Vw_` | Reporting views |
| ETL/Helper View | `Vw_<ArtifactName>` | ETL support views |
| Daily Stage | `Daily_` | Daily staging snapshots |

### Table Names

- Must be **singular** and represent the **grain** of the entity.
- Examples: `D_Item`, `F_Order_Line`

### Dual Grain Dimensions

When similar dimensional data exists at two grains:

- With company grain: `D_<Subject>` (e.g., `D_Item`)
- Without company grain: `D_<Subject>_Default` (e.g., `D_Item_Default`)

---

## 3. Column Standards

### Naming

- Name columns **entity first, then class**:
  - ✅ `load_date`
  - ❌ `date_loaded`

### Column Order

Every table must follow this column ordering:

1. **Table SID** (surrogate identifier)
2. **Natural key column(s)** — exclude SIDs other than Date SID when value is date only
3. **Dimension SID(s)** — include `D_System_Sid` if required
4. **Date SID(s)** — include `Valid_From_Date_Sid`, `Valid_To_Date_Sid` when applicable
5. **Non-dimensional attributes**
6. **Non-dimensional dates**
7. **Flags**
8. **Metrics**
9. **Audit columns:**
   - `Created_By`
   - `Created_Dt_Tm`
   - `Updated_By`
   - `Updated_Dt_Tm`
   - `Valid_From_Dt_Tm` (if required)
   - `Valid_To_Dt_Tm` (if required)
   - `MD5_CheckSum` (if required)
   - `Is_Soft_Delete_Flg` (if required)

### Adding Roles to Column Names

When the same dimension is joined multiple times, apply a **role** to the foreign key:

```
<TablePrefix>_<Role>_<ColumnName>_<Suffix>
```

| Example | Meaning |
|---------|---------|
| `D_Employee_Sid` | Employee |
| `D_Manager_Employee_Sid` | Manager (role applied) |

### Foreign Keys to D_Date

- Apply a role but **remove the table prefix**.
- Abbreviate `Date` as `Dt`.
- Example: `Employee_Hire_Dt_Sid`

---

## 4. Data Types

| Rule | Standard |
|------|----------|
| String default | `VARCHAR` / `CHAR` (not `NVARCHAR`) |
| International characters | `NVARCHAR` / `NCHAR` only when required |
| Date/time columns | `DATETIME2(x)` |
| Audit date/time | `DATETIME2(7)` |
| Monetary values | `decimal(15,2)` — USD unless specified |
| Rates | 6-digit precision |
| Integers | `bigint`, `int`, or `smallint` |
| Precision values | `decimal(p,s)` |

### Standard Abbreviations

| Term | Abbreviation | Data Type |
|------|-------------|-----------|
| Amount | `Amt` | |
| Percentage | `Pct` | `decimal(15,4)` |
| Date | `Dt` | |
| DateTime | `Dt_Tm` | |
| Description | `Desc` | |
| Flag | `Flg` | `CHAR(1)` |
| Quantity | `Qty` | `decimal(15,6)` |
| Weight | `Wgt` | `decimal(9,3)` |
| Surrogate Identifier | `Sid` | `bigint` |
| Name | `Nm` | `VARCHAR(x)` |

### Seaboard-Specific Fields

| Field | Type |
|-------|------|
| `Warehouse_Nbr` | `VARCHAR(3)` |
| `Company_Nbr` | `SMALLINT` |

---

## 5. Keys & Indexes

### Primary Keys

- Every table **must** have a primary key.
- Default PK is the surrogate identifier.
- Naming: `PK_<TableName>` (e.g., `PK_F_Order_Line`)

### Index Naming

| Type | Pattern | Example |
|------|---------|---------|
| Primary Key | `PK_<TableName>` | `PK_F_Order_Line` |
| Unique Index | `UX_<TableName>_<Columns>` | `UX_D_Item_Item_Code` |
| Non-Unique Index | `IX_<TableName>_<Columns>` | `IX_F_Order_Line_Company_Nbr` |

### Default Constraints

- Naming: `<TableName>_Default_<ColumnName>`

### Sequences

- Implemented using SQL Server **IDENTITY** columns.

---

## 6. Dimensions

### Definition

A dimension contains descriptive data (names, categories, dates, geography) used to filter and group facts.

### Standard

- Store text attributes in dimension tables, **not** in facts.
- **Exception:** Text fields that are part of the natural key must remain in the fact table.

### Dimension Lookup Logic (ETL)

| Surrogate Key | Text Value | Meaning |
|--------------|------------|---------|
| > 0 | Business value | Valid dimension row |
| 0 | Unknown | Lookup attempted, no match found |
| -1 | Not Applicable | Intentional non-join |

---

## 7. Special Handling

### Slowly Changing Data (SCD)

- `Valid_From_Date_Sid` → default `1900-01-01` when history is not provided
- `Valid_To_Date_Sid` → default `9999-12-31`

### Null Handling

- Facts **must not** contain NULL dimension keys.
- Use special dimension rows with **negative surrogate keys**.

### Flag Columns

- Pattern: `Is_<FlagName>_Flg`
- Example: `Is_Soft_Del_Flg`

### Audit Columns from Source

If source tables already have audit columns with the same names:

- **Prefix** the source column with the source context.
- Create standard DW audit columns separately.
- Example: Source `Created_Dt_Tm` → renamed `Mortality_Created_Dt_Tm`; DW column remains `Created_Dt_Tm`.

### Other Conventions

- Schema names reflect business domain/application (lowercase or camelCase, no special characters).
- Monetary values are USD using `decimal(15,2)` unless otherwise specified.

---

## 8. Data Architect Checklist

### Pre-Development

#### Documentation

- [ ] Latest Requirements and Technical Design downloaded from templates
- [ ] SharePoint project folder exists with a Design folder
- [ ] All requirements addressed in the TDD
- [ ] Prototype created (if required) and approved by business
- [ ] Ivanti Integration Catalog updates identified and documented

#### Data Model

- [ ] Data model created, standards followed, and published in ER/Studio
- [ ] ER/Studio standards applied
- [ ] EDW naming conventions followed (this document)

#### Schema Mapping (DW Projects)

- [ ] All DW schema mapping guidelines followed
- [ ] Data retention policy considered
- [ ] Incremental ETL strategy defined

#### Schema Mapping (Integration Projects)

- [ ] Complete schema mapping documented
- [ ] Appropriate integration wiki pages updated

#### Visual Studio

- [ ] DW DDL repository updated (tables, views, procedures, scripts)
- [ ] Scripts generated and stored in Design folder
- [ ] Includes staging, dimension, and fact tables

#### Estimation

- [ ] Project estimating spreadsheet created or updated
- [ ] T-shirt size estimate documented

### DevOps Tasks

- [ ] Design Review task created in DevOps, assigned to another DA or Architect Team Lead, set to **Blocked**
- [ ] Development task created in DevOps, assigned to developer or Dev Team Lead, set to **Blocked**
- [ ] Development task unblocked **only** after design review approval

### Design Review Meeting

- [ ] Meeting scheduled ≥ 24 hours in advance
- [ ] Attendees: DAs, ETL Team Lead, assigned developer
- [ ] Meeting auto-recorded and saved to project Design folder
- [ ] Invitation includes: agenda, SharePoint link, TDD, DDL scripts, estimating spreadsheet, supporting queries, data model details

A design is ready for development **only** after the Reviewer DA signs off.

### Post-Development

- [ ] Designer DA attends code review for design alignment
- [ ] DDL generated when promoting DEV → TST and TST → PRD
- [ ] Repository matches deployed code
- [ ] TDD and related documents updated for any changes during development

---

## 9. EDW Testing

### Testing New Code

1. **Compare row counts** between source and target tables.
2. **Spot-check at least one record** comparing source to target.
3. Verify **incremental processing** works as designed.
4. **Check each SID column** for all values = 0. If all are zero, the dimension lookup is likely broken.

For AS400/DB2 sources, use server links. Note DB2 syntax differences:
- No CTEs or UPDATE...FROM
- Use `FETCH FIRST # ROWS ONLY` instead of `SELECT TOP #`
- Use two single-quotes (not double-quotes) for string values inside single-quoted queries

### Testing Existing Code ("First, Do No Harm")

1. **Before changes:** Run current ETL in development. Back up the target table.
2. **After changes:** Run updated ETL. Force update of rows (insert and update separately if both are supported).
3. **Compare row counts and distinct natural key counts** between old and new tables — all counts must match.
4. **Generate column-by-column comparison** using system tables to build WHERE clauses:

```sql
-- Generate WHERE clause lines for column-by-column comparison
SELECT '      or (new.' + COLUMN_NAME + ' is null and old.' + COLUMN_NAME + ' is not null)'
    + ' or (new.' + COLUMN_NAME + ' is not null and old.' + COLUMN_NAME + ' is null)'
    + ' or (new.' + COLUMN_NAME + ' is not null and old.' + COLUMN_NAME
    + ' is not null and new.' + COLUMN_NAME + ' <> old.' + COLUMN_NAME + ')'
FROM INFORMATION_SCHEMA.COLUMNS
WHERE TABLE_NAME = '<YourTable>'
AND TABLE_SCHEMA = 'dbo'
ORDER BY ORDINAL_POSITION;
```

5. **Comment out** join columns, audit date columns, and columns you're intentionally changing.
6. A **count of 0** means the test passed — no unintended data differences.
7. If non-zero, use binary elimination (comment out half the WHERE lines at a time) to find the offending column(s).

### Testing New Columns on Existing Tables

Use `TOP` and `GROUP BY` with `ORDER BY COUNT(*) DESC` on the new column in both the dimension/fact and the source table:

```sql
SELECT TOP 10 [Item_Type_Desc], COUNT(*)
FROM [ERP_Reporting].[dbo].[D_Item]
GROUP BY [Item_Type_Desc]
ORDER BY COUNT(*) DESC;
```

Compare results against the source to verify values match.

---

## 10. Schema Mapping Reference

The EDW Schema Mapping Guide provides a consolidated inventory of all EDW artifacts:

- **ETL Process Overviews** — 3PL EDI, ADP, Dailys Yields, Mercury Gate, USDA, Safety Chain, CyberArk, etc.
- **Bridge Tables** — `B_Bank_Holiday`, `B_Company_Division_Facility_Cross_Reference`, etc.
- **Dimension Tables** — `D_Date`, `D_Company`, `D_Customer`, `D_Item`, `D_Employee`, etc. (100+ entries)
- **Fact Tables** — `F_Order_Line`, `F_Invoice`, `F_General_Ledger`, `F_Production_Log`, etc.
- **Views** — Staging, reporting, application, and gateway views
- **Obsolete Objects** — deprecated objects that must not be used for new development

**Usage:**
- Confirm object existence and classification against this guide.
- Reference **ER/Studio** as the source of truth for structure, attributes, and relationships.
- **Never** create new objects that duplicate functionality of existing non-obsolete artifacts.

---

## 11. Polaris Integration

The Polaris platform (see [STACK.md](STACK.md) §Enterprise Platform) provides data integration and pipeline orchestration capabilities that complement the traditional SQL Server EDW and Informatica ETL workflow.

### Relationship to the EDW

| Concern | Traditional EDW | Polaris |
|---------|----------------|---------|
| Physical storage | SQL Server (ERP_Reporting, stage databases) | Polaris-managed datasets |
| ETL/pipeline tool | Informatica | Polaris pipeline builder (or Informatica for legacy pipelines) |
| Data modeling source of truth | ER/Studio | ER/Studio (SQL Server objects); Polaris ontology (platform-native objects) |
| Star schema standards | All EDW naming, column, and data type standards in this document | Apply when data is consumed from or published to the SQL Server EDW |
| BI / analytics | Tableau, Power BI, Cognos | Polaris operational analytics (complements Tableau/Power BI) |

### Rules

1. **Existing EDW objects** — do not duplicate existing non-obsolete SQL Server EDW tables, dimensions, or facts inside Polaris. If the data already exists in the EDW, Polaris should consume it from the EDW (or a shared source) rather than rebuilding it.
2. **New data sources** — when onboarding a new data source, evaluate whether the pipeline should be built in Informatica (traditional) or Polaris (platform-native). The decision guide in [STACK.md](STACK.md) §Enterprise Platform applies.
3. **Naming conventions** — Polaris ontology objects should use clear, business-aligned naming. While Polaris does not use `D_` / `F_` prefixes natively, any data published from Polaris back to the SQL Server EDW must follow the naming standards in this document.
4. **Data quality** — the same testing procedures (§9) apply to data pipelines built in Polaris. Row count comparisons, spot checks, and incremental processing verification are still required.
5. **DA checklist** — Polaris-native data models are still subject to the Data Architect review checklist defined in this document.

---

## Revision Log

| Date | Author | Description |
|------|--------|-------------|
| 2026-02-13 | Ryan Mitchell | Initial creation — consolidated from Innovation wiki |
| 2026-02-17 | Ryan Mitchell | Added §11 Polaris Integration — relationship to EDW, rules, naming conventions |
