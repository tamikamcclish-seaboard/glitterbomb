# USDA Report Management — Technical Reference

## Control Data Overview

The USDA Report Management application stores report control data in a SQL Server database. This document details the database connection, table schema, and column semantics.

## Database Connection

| Property | Value |
|----------|-------|
| **Server** | `(localdb)\MSSQLLocalDB` (local dev) |
| **Database** | `usda_reports_dev` |
| **Authentication** | Windows Authentication (Integrated Security) |
| **Connection String** | `Server=(localdb)\MSSQLLocalDB;Database=usda_reports_dev;Integrated Security=True;TrustServerCertificate=True;` |

## Table: `UsdaReports`

The primary control table that drives the web application and Fabric data ingestion.

| Column | Data Type | Nullable | Default | Description |
|--------|-----------|----------|---------|-------------|
| `ReportId` | `uniqueidentifier` | No | `NEWID()` | Primary key (auto-generated GUID) |
| `ReportName` | `nvarchar(255)` | No | — | Display name of the USDA report. Unique (case-insensitive). |
| `ReportProgram` | `nvarchar(50)` | No | — | **API Endpoint Type / USDA site.** Identifies which USDA API endpoint or reporting site the data is sourced from (e.g., `MPR` = Mandatory Price Reporting, `MARS` = Market Analysis and Reporting Services). |
| `UsdaCategory` | `nvarchar(255)` | No | — | **USDA Product Type.** The commodity category the report covers (e.g., `Cattle`, `Swine`, `Sheep`, `Beef`). |
| `SourceUrl` | `nvarchar(2000)` | No | — | USDA MPR Datamart API endpoint URL for the report (e.g., `https://mpr.datamart.ams.usda.gov/services/v1.1/reports/2461?`). |
| `Description` | `nvarchar(max)` | Yes | `NULL` | Optional free-text description of the report. |
| `Frequency` | `nvarchar(50)` | No | — | How often the report is published (`Daily`, `Weekly`, `Monthly`, `Quarterly`, `Annually`, `As Released`). |
| `DataStartDate` | `date` | No | — | The earliest date data is available for this report. |
| `Status` | `nvarchar(20)` | No | — | Current report status (`Active` or `Inactive`). |
| `AddedDate` | `datetimeoffset` | No | — | Timestamp when the report was added to the system. |
| `AddedByUpn` | `nvarchar(255)` | No | — | UPN (email) of the user who added the report. |
| `AddedByDisplayName` | `nvarchar(255)` | No | — | Display name of the user who added the report. |
| `SlugId` | `nvarchar(20)` | No | — | USDA slug code used by the Fabric notebook for data ingestion (e.g., `LM_CT150`, `LM_XB459`). |
| `SlugNumber` | `nvarchar(10)` | No | — | USDA report number extracted from the source URL (e.g., `2461`, `2467`). |
| `IsForPriorDay` | `bit` | No | `0` | Indicates whether the report data applies to the prior business day (`1` = Yes, `0` = No). |
| `DayOfWeek` | `nvarchar(20)` | No | `'Workdays'` | Scheduling metadata indicating which day(s) the report is published (e.g., `Workdays`, `Monday`, `Friday`). |
| `BrowserUrl` | `nvarchar(2000)` | Yes | `NULL` | Human-readable URL for viewing the report in a browser (e.g., USDA Library at Cornell or mymarketnews.ams.usda.gov). |

## Table: `ReportInactivations`

Tracks inactivation history for reports. One-to-one relationship with `UsdaReports` via `ReportId`.

| Column | Data Type | Nullable | Default | Description |
|--------|-----------|----------|---------|-------------|
| `InactivationId` | `uniqueidentifier` | No | `NEWID()` | Primary key |
| `ReportId` | `uniqueidentifier` | No | — | Foreign key to `UsdaReports.ReportId` (CASCADE delete) |
| `InactivatedDate` | `datetimeoffset` | No | — | Timestamp when the report was inactivated |
| `InactivatedByUpn` | `nvarchar(255)` | No | — | UPN of the user who inactivated the report |
| `InactivatedByDisplayName` | `nvarchar(255)` | No | — | Display name of the user who inactivated the report |
| `Reason` | `nvarchar(max)` | No | — | Free-text reason for inactivation |

## Key Column Notes

### `ReportProgram` → API Endpoint Type / USDA Site

This column identifies which USDA API endpoint or reporting program the data originates from:

- **`MPR`** — Mandatory Price Reporting. Livestock and meat market data reported under the Livestock Mandatory Reporting Act. Source: [USDA AMS MPR](https://www.ams.usda.gov/market-news/livestock-poultry-grain)
- **`MARS`** — Market Analysis and Reporting Services. Broader agricultural market data and analysis.

### `UsdaCategory` → USDA Product Type

This column classifies the report by the commodity or product type being reported:

| Value | Description |
|-------|-------------|
| `BEEF` | Beef and cattle-related reports (boxed beef, cutout, slaughter, trimmings) |
| `PORK` | Pork and swine-related reports (FOB plant, hog, pork cuts) |

## Seed Data

- **SQL seed script**: `api/Data/Seeds/seed_initial_reports.sql` (13 MPR reports, idempotent, includes `BrowserUrl`, `IsForPriorDay`, and `DayOfWeek`)
- **In-code dev seed**: `api/Program.cs` (5 sample reports, runs on startup if table is empty — fallback only)
