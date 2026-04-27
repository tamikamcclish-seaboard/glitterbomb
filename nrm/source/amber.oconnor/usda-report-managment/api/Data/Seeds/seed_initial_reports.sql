-- =============================================================
-- USDA Report Management — Initial Seed Data
-- 13 MPR reports sourced from USDA Agricultural Marketing Service
-- Safe to re-run (idempotent — IF NOT EXISTS per report name)
-- Target: Azure SQL Database, table: [dbo].[UsdaReports]
-- =============================================================
--
-- SlugId: USDA report codes (e.g., LM_HG217, LM_PK602)
-- used by the Fabric notebook for data ingestion.
--
-- SlugNumber: USDA report number from the API URL (e.g., 2675, 2461).
--
-- SourceUrl: USDA MPR Datamart API endpoint for the report.
--
-- BrowserUrl: Human-readable URL for viewing the report in a browser.
--
-- Run after: dotnet ef database update (migration applied)
-- =============================================================

-- Row 1 — Daily Direct Hogs - Afternoon
IF NOT EXISTS (SELECT 1 FROM [dbo].[UsdaReports] WHERE [ReportName] = N'Daily Direct Hogs - Afternoon')
BEGIN
    INSERT INTO [dbo].[UsdaReports]
        ([ReportId], [ReportName], [ReportProgram], [UsdaCategory], [SourceUrl],
         [Description], [Frequency], [DataStartDate], [Status],
         [AddedDate], [AddedByUpn], [AddedByDisplayName], [SlugId], [SlugNumber],
         [IsForPriorDay], [DayOfWeek], [BrowserUrl])
    VALUES
        (NEWID(),
         N'Daily Direct Hogs - Afternoon', N'MPR', N'BEEF',
         N'https://mpr.datamart.ams.usda.gov/services/v1.1/reports/2675?',
         NULL, N'Daily', '2001-04-02', N'Active',
         SYSDATETIMEOFFSET(),
         N'system@seaboardfoods.com', N'System Import',
         N'LM_HG217', N'2675', 0, N'Workdays',
         N'https://usda.library.cornell.edu/concern/publications/z890rt27m?locale=en');
END

-- Row 2 — Daily Direct Prior Day Sow and Boar
IF NOT EXISTS (SELECT 1 FROM [dbo].[UsdaReports] WHERE [ReportName] = N'Daily Direct Prior Day Sow and Boar')
BEGIN
    INSERT INTO [dbo].[UsdaReports]
        ([ReportId], [ReportName], [ReportProgram], [UsdaCategory], [SourceUrl],
         [Description], [Frequency], [DataStartDate], [Status],
         [AddedDate], [AddedByUpn], [AddedByDisplayName], [SlugId], [SlugNumber],
         [IsForPriorDay], [DayOfWeek], [BrowserUrl])
    VALUES
        (NEWID(),
         N'Daily Direct Prior Day Sow and Boar', N'MPR', N'BEEF',
         N'https://mpr.datamart.ams.usda.gov/services/v1.1/reports/3452?',
         NULL, N'Daily', '2001-04-02', N'Active',
         SYSDATETIMEOFFSET(),
         N'system@seaboardfoods.com', N'System Import',
         N'LM_HG234', N'3452', 0, N'Workdays',
         N'https://usda.library.cornell.edu/concern/publications/z890rt27m?locale=en');
END

-- Row 3 — National Daily Direct Prior Day Slaughtered Swine
IF NOT EXISTS (SELECT 1 FROM [dbo].[UsdaReports] WHERE [ReportName] = N'National Daily Direct Prior Day Slaughtered Swine')
BEGIN
    INSERT INTO [dbo].[UsdaReports]
        ([ReportId], [ReportName], [ReportProgram], [UsdaCategory], [SourceUrl],
         [Description], [Frequency], [DataStartDate], [Status],
         [AddedDate], [AddedByUpn], [AddedByDisplayName], [SlugId], [SlugNumber],
         [IsForPriorDay], [DayOfWeek], [BrowserUrl])
    VALUES
        (NEWID(),
         N'National Daily Direct Prior Day Slaughtered Swine', N'MPR', N'BEEF',
         N'https://mpr.datamart.ams.usda.gov/services/v1.1/reports/2511?',
         NULL, N'Daily', '2001-04-02', N'Active',
         SYSDATETIMEOFFSET(),
         N'system@seaboardfoods.com', N'System Import',
         N'LM_HG201', N'2511', 0, N'Workdays',
         N'https://mymarketnews.ams.usda.gov/viewReport/2511');
END

-- Row 4 — National Daily Pork FOB Plant - Negotiated Sales - Afternoon
IF NOT EXISTS (SELECT 1 FROM [dbo].[UsdaReports] WHERE [ReportName] = N'National Daily Pork FOB Plant - Negotiated Sales - Afternoon')
BEGIN
    INSERT INTO [dbo].[UsdaReports]
        ([ReportId], [ReportName], [ReportProgram], [UsdaCategory], [SourceUrl],
         [Description], [Frequency], [DataStartDate], [Status],
         [AddedDate], [AddedByUpn], [AddedByDisplayName], [SlugId], [SlugNumber],
         [IsForPriorDay], [DayOfWeek], [BrowserUrl])
    VALUES
        (NEWID(),
         N'National Daily Pork FOB Plant - Negotiated Sales - Afternoon', N'MPR', N'PORK',
         N'https://mpr.datamart.ams.usda.gov/services/v1.1/reports/2498?',
         NULL, N'Daily', '2001-04-02', N'Active',
         SYSDATETIMEOFFSET(),
         N'system@seaboardfoods.com', N'System Import',
         N'LM_PK602', N'2498', 0, N'Workdays',
         N'https://usda.library.cornell.edu/concern/publications/z890rt27m?locale=en');
END

-- Row 5 — National Weekly Boxed Beef Cutout & Boxed Beef Cuts - Negotiated Sales
IF NOT EXISTS (SELECT 1 FROM [dbo].[UsdaReports] WHERE [ReportName] = N'National Weekly Boxed Beef Cutout & Boxed Beef Cuts - Negotiated Sales')
BEGIN
    INSERT INTO [dbo].[UsdaReports]
        ([ReportId], [ReportName], [ReportProgram], [UsdaCategory], [SourceUrl],
         [Description], [Frequency], [DataStartDate], [Status],
         [AddedDate], [AddedByUpn], [AddedByDisplayName], [SlugId], [SlugNumber],
         [IsForPriorDay], [DayOfWeek], [BrowserUrl])
    VALUES
        (NEWID(),
         N'National Weekly Boxed Beef Cutout & Boxed Beef Cuts - Negotiated Sales', N'MPR', N'BEEF',
         N'https://mpr.datamart.ams.usda.gov/services/v1.1/reports/2461?',
         NULL, N'Weekly', '2001-04-02', N'Active',
         SYSDATETIMEOFFSET(),
         N'system@seaboardfoods.com', N'System Import',
         N'LM_XB459', N'2461', 0, N'Friday',
         N'https://usda.library.cornell.edu/concern/publications/z890rt27m?locale=en');
END

-- Row 6 — National Weekly Pork FOB Omaha - Negotiated Sales
IF NOT EXISTS (SELECT 1 FROM [dbo].[UsdaReports] WHERE [ReportName] = N'National Weekly Pork FOB Omaha - Negotiated Sales')
BEGIN
    INSERT INTO [dbo].[UsdaReports]
        ([ReportId], [ReportName], [ReportProgram], [UsdaCategory], [SourceUrl],
         [Description], [Frequency], [DataStartDate], [Status],
         [AddedDate], [AddedByUpn], [AddedByDisplayName], [SlugId], [SlugNumber],
         [IsForPriorDay], [DayOfWeek], [BrowserUrl])
    VALUES
        (NEWID(),
         N'National Weekly Pork FOB Omaha - Negotiated Sales', N'MPR', N'PORK',
         N'https://mpr.datamart.ams.usda.gov/services/v1.1/reports/2501?',
         NULL, N'Weekly', '2001-04-02', N'Active',
         SYSDATETIMEOFFSET(),
         N'system@seaboardfoods.com', N'System Import',
         N'LM_PK611', N'2501', 0, N'Friday',
         N'https://usda.library.cornell.edu/concern/publications/z890rt27m?locale=en');
END

-- Row 7 — National Weekly Pork FOB Plant - Export Sales
IF NOT EXISTS (SELECT 1 FROM [dbo].[UsdaReports] WHERE [ReportName] = N'National Weekly Pork FOB Plant - Export Sales')
BEGIN
    INSERT INTO [dbo].[UsdaReports]
        ([ReportId], [ReportName], [ReportProgram], [UsdaCategory], [SourceUrl],
         [Description], [Frequency], [DataStartDate], [Status],
         [AddedDate], [AddedByUpn], [AddedByDisplayName], [SlugId], [SlugNumber],
         [IsForPriorDay], [DayOfWeek], [BrowserUrl])
    VALUES
        (NEWID(),
         N'National Weekly Pork FOB Plant - Export Sales', N'MPR', N'PORK',
         N'https://mpr.datamart.ams.usda.gov/services/v1.1/reports/2508?',
         NULL, N'Weekly', '2001-04-02', N'Active',
         SYSDATETIMEOFFSET(),
         N'system@seaboardfoods.com', N'System Import',
         N'LM_PK640', N'2508', 0, N'Friday',
         N'https://usda.library.cornell.edu/concern/publications/z890rt27m?locale=en');
END

-- Row 8 — National Weekly Pork FOB Plant - Formula Sales
IF NOT EXISTS (SELECT 1 FROM [dbo].[UsdaReports] WHERE [ReportName] = N'National Weekly Pork FOB Plant - Formula Sales')
BEGIN
    INSERT INTO [dbo].[UsdaReports]
        ([ReportId], [ReportName], [ReportProgram], [UsdaCategory], [SourceUrl],
         [Description], [Frequency], [DataStartDate], [Status],
         [AddedDate], [AddedByUpn], [AddedByDisplayName], [SlugId], [SlugNumber],
         [IsForPriorDay], [DayOfWeek], [BrowserUrl])
    VALUES
        (NEWID(),
         N'National Weekly Pork FOB Plant - Formula Sales', N'MPR', N'PORK',
         N'https://mpr.datamart.ams.usda.gov/services/v1.1/reports/2504?',
         NULL, N'Weekly', '2001-04-02', N'Active',
         SYSDATETIMEOFFSET(),
         N'system@seaboardfoods.com', N'System Import',
         N'LM_PK620', N'2504', 0, N'Friday',
         N'https://usda.library.cornell.edu/concern/publications/z890rt27m?locale=en');
END

-- Row 9 — National Weekly Pork FOB Plant - Forward Sales
IF NOT EXISTS (SELECT 1 FROM [dbo].[UsdaReports] WHERE [ReportName] = N'National Weekly Pork FOB Plant - Forward Sales')
BEGIN
    INSERT INTO [dbo].[UsdaReports]
        ([ReportId], [ReportName], [ReportProgram], [UsdaCategory], [SourceUrl],
         [Description], [Frequency], [DataStartDate], [Status],
         [AddedDate], [AddedByUpn], [AddedByDisplayName], [SlugId], [SlugNumber],
         [IsForPriorDay], [DayOfWeek], [BrowserUrl])
    VALUES
        (NEWID(),
         N'National Weekly Pork FOB Plant - Forward Sales', N'MPR', N'PORK',
         N'https://mpr.datamart.ams.usda.gov/services/v1.1/reports/2506?',
         NULL, N'Weekly', '2001-04-02', N'Active',
         SYSDATETIMEOFFSET(),
         N'system@seaboardfoods.com', N'System Import',
         N'LM_PK630', N'2506', 0, N'Friday',
         N'https://usda.library.cornell.edu/concern/publications/z890rt27m?locale=en');
END

-- Row 10 — National Weekly Pork FOB Plant - Negotiated Sales
IF NOT EXISTS (SELECT 1 FROM [dbo].[UsdaReports] WHERE [ReportName] = N'National Weekly Pork FOB Plant - Negotiated Sales')
BEGIN
    INSERT INTO [dbo].[UsdaReports]
        ([ReportId], [ReportName], [ReportProgram], [UsdaCategory], [SourceUrl],
         [Description], [Frequency], [DataStartDate], [Status],
         [AddedDate], [AddedByUpn], [AddedByDisplayName], [SlugId], [SlugNumber],
         [IsForPriorDay], [DayOfWeek], [BrowserUrl])
    VALUES
        (NEWID(),
         N'National Weekly Pork FOB Plant - Negotiated Sales', N'MPR', N'PORK',
         N'https://mpr.datamart.ams.usda.gov/services/v1.1/reports/2500?',
         NULL, N'Weekly', '2001-04-02', N'Active',
         SYSDATETIMEOFFSET(),
         N'system@seaboardfoods.com', N'System Import',
         N'LM_PK610', N'2500', 0, N'Friday',
         N'https://usda.library.cornell.edu/concern/publications/z890rt27m?locale=en');
END

-- Row 11 — National Weekly Pork Report FOB Plant - Comprehensive
IF NOT EXISTS (SELECT 1 FROM [dbo].[UsdaReports] WHERE [ReportName] = N'National Weekly Pork Report FOB Plant - Comprehensive')
BEGIN
    INSERT INTO [dbo].[UsdaReports]
        ([ReportId], [ReportName], [ReportProgram], [UsdaCategory], [SourceUrl],
         [Description], [Frequency], [DataStartDate], [Status],
         [AddedDate], [AddedByUpn], [AddedByDisplayName], [SlugId], [SlugNumber],
         [IsForPriorDay], [DayOfWeek], [BrowserUrl])
    VALUES
        (NEWID(),
         N'National Weekly Pork Report FOB Plant - Comprehensive', N'MPR', N'PORK',
         N'https://mpr.datamart.ams.usda.gov/services/v1.1/reports/2680?',
         NULL, N'Weekly', '2001-04-02', N'Active',
         SYSDATETIMEOFFSET(),
         N'system@seaboardfoods.com', N'System Import',
         N'LM_PK680', N'2680', 0, N'Friday',
         N'https://usda.library.cornell.edu/concern/publications/z890rt27m?locale=en');
END

-- Row 12 — National Weekly Pork Report FOB Plant - Specialty
IF NOT EXISTS (SELECT 1 FROM [dbo].[UsdaReports] WHERE [ReportName] = N'National Weekly Pork Report FOB Plant - Specialty')
BEGIN
    INSERT INTO [dbo].[UsdaReports]
        ([ReportId], [ReportName], [ReportProgram], [UsdaCategory], [SourceUrl],
         [Description], [Frequency], [DataStartDate], [Status],
         [AddedDate], [AddedByUpn], [AddedByDisplayName], [SlugId], [SlugNumber],
         [IsForPriorDay], [DayOfWeek], [BrowserUrl])
    VALUES
        (NEWID(),
         N'National Weekly Pork Report FOB Plant - Specialty', N'MPR', N'PORK',
         N'https://mpr.datamart.ams.usda.gov/services/v1.1/reports/2702?',
         NULL, N'Weekly', '2001-04-02', N'Active',
         SYSDATETIMEOFFSET(),
         N'system@seaboardfoods.com', N'System Import',
         N'LM_PK650', N'2702', 0, N'Friday',
         N'https://usda.library.cornell.edu/concern/publications/z890rt27m?locale=en');
END

-- Row 13 — National/Regional Weekly Boneless Processing Beef and Beef Trimmings
IF NOT EXISTS (SELECT 1 FROM [dbo].[UsdaReports] WHERE [ReportName] = N'National/Regional Weekly Boneless Processing Beef and Beef Trimmings')
BEGIN
    INSERT INTO [dbo].[UsdaReports]
        ([ReportId], [ReportName], [ReportProgram], [UsdaCategory], [SourceUrl],
         [Description], [Frequency], [DataStartDate], [Status],
         [AddedDate], [AddedByUpn], [AddedByDisplayName], [SlugId], [SlugNumber],
         [IsForPriorDay], [DayOfWeek], [BrowserUrl])
    VALUES
        (NEWID(),
         N'National/Regional Weekly Boneless Processing Beef and Beef Trimmings', N'MPR', N'BEEF',
         N'https://mpr.datamart.ams.usda.gov/services/v1.1/reports/2462?',
         NULL, N'Weekly', '2001-04-02', N'Active',
         SYSDATETIMEOFFSET(),
         N'system@seaboardfoods.com', N'System Import',
         N'LM_XB460', N'2462', 0, N'Friday',
         N'https://usda.library.cornell.edu/concern/publications/z890rt27m?locale=en');
END
-- =============================================================
-- USDA Report Management — Initial Seed Data
-- 13 MPR reports sourced from USDA Agricultural Marketing Service
-- Safe to re-run (idempotent — IF NOT EXISTS per report name)
-- Target: Azure SQL Database, table: [dbo].[UsdaReports]
-- =============================================================
--
-- Column name note: EF Core uses PascalCase column names (no
-- snake_case naming convention configured). Column names match
-- C# property names exactly as defined in the migration
-- 20260414000000_InitialSchema.cs.
--
-- SlugId: Real USDA report codes (e.g., LM_HG217, LM_PK602)
-- used by the Fabric notebook for data ingestion.
--
-- SlugNumber: USDA report number from the API URL (e.g., 2675, 2461).
--
-- SourceUrl: USDA MPR Datamart API endpoint for the report.
--
-- Run after: dotnet ef database update (migration applied)
-- =============================================================

-- Row 1 — Daily Direct Hogs - Afternoon
IF NOT EXISTS (SELECT 1 FROM [dbo].[UsdaReports] WHERE [ReportName] = N'Daily Direct Hogs - Afternoon')
BEGIN
    INSERT INTO [dbo].[UsdaReports]
        ([ReportId], [ReportName], [ReportProgram], [UsdaCategory], [SourceUrl],
         [Description], [Frequency], [DataStartDate], [Status],
         [AddedDate], [AddedByUpn], [AddedByDisplayName], [SlugId], [SlugNumber],
         [IsForPriorDay], [DayOfWeek])
    VALUES
        (NEWID(),
         N'Daily Direct Hogs - Afternoon', N'MPR', N'BEEF',
         N'https://mpr.datamart.ams.usda.gov/services/v1.1/reports/2675?',
         NULL, N'D', '2001-04-02', N'Active',
         SYSDATETIMEOFFSET(),
         N'system@seaboardfoods.com', N'System Import',
         N'LM_HG217', N'2675', 0, N'Workdays');
END

-- Row 2 — Daily Direct Prior Day Sow and Boar
IF NOT EXISTS (SELECT 1 FROM [dbo].[UsdaReports] WHERE [ReportName] = N'Daily Direct Prior Day Sow and Boar')
BEGIN
    INSERT INTO [dbo].[UsdaReports]
        ([ReportId], [ReportName], [ReportProgram], [UsdaCategory], [SourceUrl],
         [Description], [Frequency], [DataStartDate], [Status],
         [AddedDate], [AddedByUpn], [AddedByDisplayName], [SlugId], [SlugNumber],
         [IsForPriorDay], [DayOfWeek])
    VALUES
        (NEWID(),
         N'Daily Direct Prior Day Sow and Boar', N'MPR', N'BEEF',
         N'https://mpr.datamart.ams.usda.gov/services/v1.1/reports/3452?',
         NULL, N'D', '2001-04-02', N'Active',
         SYSDATETIMEOFFSET(),
         N'system@seaboardfoods.com', N'System Import',
         N'LM_HG234', N'3452', 0, N'Workdays');
END

-- Row 3 — National Daily Direct Prior Day Slaughtered Swine
IF NOT EXISTS (SELECT 1 FROM [dbo].[UsdaReports] WHERE [ReportName] = N'National Daily Direct Prior Day Slaughtered Swine')
BEGIN
    INSERT INTO [dbo].[UsdaReports]
        ([ReportId], [ReportName], [ReportProgram], [UsdaCategory], [SourceUrl],
         [Description], [Frequency], [DataStartDate], [Status],
         [AddedDate], [AddedByUpn], [AddedByDisplayName], [SlugId], [SlugNumber],
         [IsForPriorDay], [DayOfWeek])
    VALUES
        (NEWID(),
         N'National Daily Direct Prior Day Slaughtered Swine', N'MPR', N'BEEF',
         N'https://mpr.datamart.ams.usda.gov/services/v1.1/reports/2511?',
         NULL, N'D', '2001-04-02', N'Active',
         SYSDATETIMEOFFSET(),
         N'system@seaboardfoods.com', N'System Import',
         N'LM_HG201', N'2511', 0, N'Workdays');
END

-- Row 4 — National Daily Pork FOB Plant - Negotiated Sales - Afternoon
IF NOT EXISTS (SELECT 1 FROM [dbo].[UsdaReports] WHERE [ReportName] = N'National Daily Pork FOB Plant - Negotiated Sales - Afternoon')
BEGIN
    INSERT INTO [dbo].[UsdaReports]
        ([ReportId], [ReportName], [ReportProgram], [UsdaCategory], [SourceUrl],
         [Description], [Frequency], [DataStartDate], [Status],
         [AddedDate], [AddedByUpn], [AddedByDisplayName], [SlugId], [SlugNumber],
         [IsForPriorDay], [DayOfWeek])
    VALUES
        (NEWID(),
         N'National Daily Pork FOB Plant - Negotiated Sales - Afternoon', N'MPR', N'PORK',
         N'https://mpr.datamart.ams.usda.gov/services/v1.1/reports/2498?',
         NULL, N'D', '2001-04-02', N'Active',
         SYSDATETIMEOFFSET(),
         N'system@seaboardfoods.com', N'System Import',
         N'LM_PK602', N'2498', 0, N'Workdays');
END

-- Row 5 — National Weekly Boxed Beef Cutout & Boxed Beef Cuts - Negotiated Sales
IF NOT EXISTS (SELECT 1 FROM [dbo].[UsdaReports] WHERE [ReportName] = N'National Weekly Boxed Beef Cutout & Boxed Beef Cuts - Negotiated Sales')
BEGIN
    INSERT INTO [dbo].[UsdaReports]
        ([ReportId], [ReportName], [ReportProgram], [UsdaCategory], [SourceUrl],
         [Description], [Frequency], [DataStartDate], [Status],
         [AddedDate], [AddedByUpn], [AddedByDisplayName], [SlugId], [SlugNumber],
         [IsForPriorDay], [DayOfWeek])
    VALUES
        (NEWID(),
         N'National Weekly Boxed Beef Cutout & Boxed Beef Cuts - Negotiated Sales', N'MPR', N'BEEF',
         N'https://mpr.datamart.ams.usda.gov/services/v1.1/reports/2461?',
         NULL, N'WF', '2001-04-02', N'Active',
         SYSDATETIMEOFFSET(),
         N'system@seaboardfoods.com', N'System Import',
         N'LM_XB459', N'2461', 0, N'Friday');
END

-- Row 6 — National Weekly Pork FOB Omaha - Negotiated Sales
IF NOT EXISTS (SELECT 1 FROM [dbo].[UsdaReports] WHERE [ReportName] = N'National Weekly Pork FOB Omaha - Negotiated Sales')
BEGIN
    INSERT INTO [dbo].[UsdaReports]
        ([ReportId], [ReportName], [ReportProgram], [UsdaCategory], [SourceUrl],
         [Description], [Frequency], [DataStartDate], [Status],
         [AddedDate], [AddedByUpn], [AddedByDisplayName], [SlugId], [SlugNumber],
         [IsForPriorDay], [DayOfWeek])
    VALUES
        (NEWID(),
         N'National Weekly Pork FOB Omaha - Negotiated Sales', N'MPR', N'PORK',
         N'https://mpr.datamart.ams.usda.gov/services/v1.1/reports/2501?',
         NULL, N'WF', '2001-04-02', N'Active',
         SYSDATETIMEOFFSET(),
         N'system@seaboardfoods.com', N'System Import',
         N'LM_PK611', N'2501', 0, N'Friday');
END

-- Row 7 — National Weekly Pork FOB Plant - Export Sales
IF NOT EXISTS (SELECT 1 FROM [dbo].[UsdaReports] WHERE [ReportName] = N'National Weekly Pork FOB Plant - Export Sales')
BEGIN
    INSERT INTO [dbo].[UsdaReports]
        ([ReportId], [ReportName], [ReportProgram], [UsdaCategory], [SourceUrl],
         [Description], [Frequency], [DataStartDate], [Status],
         [AddedDate], [AddedByUpn], [AddedByDisplayName], [SlugId], [SlugNumber],
         [IsForPriorDay], [DayOfWeek])
    VALUES
        (NEWID(),
         N'National Weekly Pork FOB Plant - Export Sales', N'MPR', N'PORK',
         N'https://mpr.datamart.ams.usda.gov/services/v1.1/reports/2508?',
         NULL, N'WF', '2001-04-02', N'Active',
         SYSDATETIMEOFFSET(),
         N'system@seaboardfoods.com', N'System Import',
         N'LM_PK640', N'2508', 0, N'Friday');
END

-- Row 8 — National Weekly Pork FOB Plant - Formula Sales
IF NOT EXISTS (SELECT 1 FROM [dbo].[UsdaReports] WHERE [ReportName] = N'National Weekly Pork FOB Plant - Formula Sales')
BEGIN
    INSERT INTO [dbo].[UsdaReports]
        ([ReportId], [ReportName], [ReportProgram], [UsdaCategory], [SourceUrl],
         [Description], [Frequency], [DataStartDate], [Status],
         [AddedDate], [AddedByUpn], [AddedByDisplayName], [SlugId], [SlugNumber],
         [IsForPriorDay], [DayOfWeek])
    VALUES
        (NEWID(),
         N'National Weekly Pork FOB Plant - Formula Sales', N'MPR', N'PORK',
         N'https://mpr.datamart.ams.usda.gov/services/v1.1/reports/2504?',
         NULL, N'WF', '2001-04-02', N'Active',
         SYSDATETIMEOFFSET(),
         N'system@seaboardfoods.com', N'System Import',
         N'LM_PK620', N'2504', 0, N'Friday');
END

-- Row 9 — National Weekly Pork FOB Plant - Forward Sales
IF NOT EXISTS (SELECT 1 FROM [dbo].[UsdaReports] WHERE [ReportName] = N'National Weekly Pork FOB Plant - Forward Sales')
BEGIN
    INSERT INTO [dbo].[UsdaReports]
        ([ReportId], [ReportName], [ReportProgram], [UsdaCategory], [SourceUrl],
         [Description], [Frequency], [DataStartDate], [Status],
         [AddedDate], [AddedByUpn], [AddedByDisplayName], [SlugId], [SlugNumber],
         [IsForPriorDay], [DayOfWeek])
    VALUES
        (NEWID(),
         N'National Weekly Pork FOB Plant - Forward Sales', N'MPR', N'PORK',
         N'https://mpr.datamart.ams.usda.gov/services/v1.1/reports/2506?',
         NULL, N'WF', '2001-04-02', N'Active',
         SYSDATETIMEOFFSET(),
         N'system@seaboardfoods.com', N'System Import',
         N'LM_PK630', N'2506', 0, N'Friday');
END

-- Row 10 — National Weekly Pork FOB Plant - Negotiated Sales
IF NOT EXISTS (SELECT 1 FROM [dbo].[UsdaReports] WHERE [ReportName] = N'National Weekly Pork FOB Plant - Negotiated Sales')
BEGIN
    INSERT INTO [dbo].[UsdaReports]
        ([ReportId], [ReportName], [ReportProgram], [UsdaCategory], [SourceUrl],
         [Description], [Frequency], [DataStartDate], [Status],
         [AddedDate], [AddedByUpn], [AddedByDisplayName], [SlugId], [SlugNumber],
         [IsForPriorDay], [DayOfWeek])
    VALUES
        (NEWID(),
         N'National Weekly Pork FOB Plant - Negotiated Sales', N'MPR', N'PORK',
         N'https://mpr.datamart.ams.usda.gov/services/v1.1/reports/2500?',
         NULL, N'WF', '2001-04-02', N'Active',
         SYSDATETIMEOFFSET(),
         N'system@seaboardfoods.com', N'System Import',
         N'LM_PK610', N'2500', 0, N'Friday');
END

-- Row 11 — National Weekly Pork Report FOB Plant - Comprehensive
IF NOT EXISTS (SELECT 1 FROM [dbo].[UsdaReports] WHERE [ReportName] = N'National Weekly Pork Report FOB Plant - Comprehensive')
BEGIN
    INSERT INTO [dbo].[UsdaReports]
        ([ReportId], [ReportName], [ReportProgram], [UsdaCategory], [SourceUrl],
         [Description], [Frequency], [DataStartDate], [Status],
         [AddedDate], [AddedByUpn], [AddedByDisplayName], [SlugId], [SlugNumber],
         [IsForPriorDay], [DayOfWeek])
    VALUES
        (NEWID(),
         N'National Weekly Pork Report FOB Plant - Comprehensive', N'MPR', N'PORK',
         N'https://mpr.datamart.ams.usda.gov/services/v1.1/reports/2680?',
         NULL, N'WF', '2001-04-02', N'Active',
         SYSDATETIMEOFFSET(),
         N'system@seaboardfoods.com', N'System Import',
         N'LM_PK680', N'2680', 0, N'Friday');
END

-- Row 12 — National Weekly Pork Report FOB Plant - Specialty
IF NOT EXISTS (SELECT 1 FROM [dbo].[UsdaReports] WHERE [ReportName] = N'National Weekly Pork Report FOB Plant - Specialty')
BEGIN
    INSERT INTO [dbo].[UsdaReports]
        ([ReportId], [ReportName], [ReportProgram], [UsdaCategory], [SourceUrl],
         [Description], [Frequency], [DataStartDate], [Status],
         [AddedDate], [AddedByUpn], [AddedByDisplayName], [SlugId], [SlugNumber],
         [IsForPriorDay], [DayOfWeek])
    VALUES
        (NEWID(),
         N'National Weekly Pork Report FOB Plant - Specialty', N'MPR', N'PORK',
         N'https://mpr.datamart.ams.usda.gov/services/v1.1/reports/2702?',
         NULL, N'WF', '2001-04-02', N'Active',
         SYSDATETIMEOFFSET(),
         N'system@seaboardfoods.com', N'System Import',
         N'LM_PK650', N'2702', 0, N'Friday');
END

-- Row 13 — National/Regional Weekly Boneless Processing Beef and Beef Trimmings
IF NOT EXISTS (SELECT 1 FROM [dbo].[UsdaReports] WHERE [ReportName] = N'National/Regional Weekly Boneless Processing Beef and Beef Trimmings')
BEGIN
    INSERT INTO [dbo].[UsdaReports]
        ([ReportId], [ReportName], [ReportProgram], [UsdaCategory], [SourceUrl],
         [Description], [Frequency], [DataStartDate], [Status],
         [AddedDate], [AddedByUpn], [AddedByDisplayName], [SlugId], [SlugNumber],
         [IsForPriorDay], [DayOfWeek])
    VALUES
        (NEWID(),
         N'National/Regional Weekly Boneless Processing Beef and Beef Trimmings', N'MPR', N'BEEF',
         N'https://mpr.datamart.ams.usda.gov/services/v1.1/reports/2462?',
         NULL, N'WF', '2001-04-02', N'Active',
         SYSDATETIMEOFFSET(),
         N'system@seaboardfoods.com', N'System Import',
         N'LM_XB460', N'2462', 0, N'Friday');
END
-- =============================================================
-- USDA Report Management — Initial Seed Data
-- 13 MPR reports sourced from USDA Agricultural Marketing Service
-- Safe to re-run (idempotent — IF NOT EXISTS per report name)
-- Target: Azure SQL Database, table: [dbo].[UsdaReports]
-- =============================================================
--
-- Column name note: EF Core uses PascalCase column names (no
-- snake_case naming convention configured). Column names match
-- C# property names exactly as defined in the migration
-- 20260414000000_InitialSchema.cs.
--
-- SlugId: Real USDA report codes (e.g., LM_CT150, LM_HG201)
-- used by the Fabric notebook for data ingestion.
--
-- Run after: dotnet ef database update (migration applied)
-- =============================================================

-- Row 1 — National Weekly Cattle and Beef Summary
IF NOT EXISTS (SELECT 1 FROM [dbo].[UsdaReports] WHERE [ReportName] = N'National Weekly Cattle and Beef Summary')
BEGIN
    INSERT INTO [dbo].[UsdaReports]
        ([ReportId], [ReportName], [ReportProgram], [UsdaCategory], [SourceUrl],
         [Description], [Frequency], [DataStartDate], [Status],
         [AddedDate], [AddedByUpn], [AddedByDisplayName], [SlugId], [SlugNumber])
    VALUES
        ('e4a3b2c1-d5e6-4f7a-8b9c-0d1e2f3a4b57',
         N'National Weekly Cattle and Beef Summary', N'MPR', N'Cattle',
         N'https://www.ams.usda.gov/mnreports/ams_2467.htm',
         NULL, N'Weekly', '2001-04-02', N'Active',
         '2024-01-01T00:00:00+00:00',
         N'system@seaboardfoods.com', N'System Import',
         N'LM_CT150', N'2467');
END

-- Row 2 — National Daily Cattle and Beef Summary
IF NOT EXISTS (SELECT 1 FROM [dbo].[UsdaReports] WHERE [ReportName] = N'National Daily Cattle and Beef Summary')
BEGIN
    INSERT INTO [dbo].[UsdaReports]
        ([ReportId], [ReportName], [ReportProgram], [UsdaCategory], [SourceUrl],
         [Description], [Frequency], [DataStartDate], [Status],
         [AddedDate], [AddedByUpn], [AddedByDisplayName], [SlugId], [SlugNumber])
    VALUES
        ('f5b4c3d2-e6f7-4a8b-9c0d-1e2f3a4b5c58',
         N'National Daily Cattle and Beef Summary', N'MPR', N'Cattle',
         N'https://www.ams.usda.gov/mnreports/ams_2466.htm',
         NULL, N'Daily', '2001-04-02', N'Active',
         '2024-01-01T00:00:00+00:00',
         N'system@seaboardfoods.com', N'System Import',
         N'LM_CT169', N'2466');
END

-- Row 3 — Weekly Swine Summary
IF NOT EXISTS (SELECT 1 FROM [dbo].[UsdaReports] WHERE [ReportName] = N'Weekly Swine Summary')
BEGIN
    INSERT INTO [dbo].[UsdaReports]
        ([ReportId], [ReportName], [ReportProgram], [UsdaCategory], [SourceUrl],
         [Description], [Frequency], [DataStartDate], [Status],
         [AddedDate], [AddedByUpn], [AddedByDisplayName], [SlugId], [SlugNumber])
    VALUES
        ('a6c5d4e3-f7a8-4b9c-8d1e-2f3a4b5c6d59',
         N'Weekly Swine Summary', N'MPR', N'Swine',
         N'https://www.ams.usda.gov/mnreports/ams_2474.htm',
         NULL, N'Weekly', '2001-04-02', N'Active',
         '2024-01-01T00:00:00+00:00',
         N'system@seaboardfoods.com', N'System Import',
         N'LM_HG201', N'2474');
END

-- Row 4 — Daily Swine Summary
IF NOT EXISTS (SELECT 1 FROM [dbo].[UsdaReports] WHERE [ReportName] = N'Daily Swine Summary')
BEGIN
    INSERT INTO [dbo].[UsdaReports]
        ([ReportId], [ReportName], [ReportProgram], [UsdaCategory], [SourceUrl],
         [Description], [Frequency], [DataStartDate], [Status],
         [AddedDate], [AddedByUpn], [AddedByDisplayName], [SlugId], [SlugNumber])
    VALUES
        ('b7d6e5f4-a8b9-4c0d-8e2f-3a4b5c6d7e60',
         N'Daily Swine Summary', N'MPR', N'Swine',
         N'https://www.ams.usda.gov/mnreports/ams_2473.htm',
         NULL, N'Daily', '2001-04-02', N'Active',
         '2024-01-01T00:00:00+00:00',
         N'system@seaboardfoods.com', N'System Import',
         N'LM_HG202', N'2473');
END

-- Row 5 — Boxed Beef Cutout and Boxed Beef Cuts
IF NOT EXISTS (SELECT 1 FROM [dbo].[UsdaReports] WHERE [ReportName] = N'Boxed Beef Cutout and Boxed Beef Cuts')
BEGIN
    INSERT INTO [dbo].[UsdaReports]
        ([ReportId], [ReportName], [ReportProgram], [UsdaCategory], [SourceUrl],
         [Description], [Frequency], [DataStartDate], [Status],
         [AddedDate], [AddedByUpn], [AddedByDisplayName], [SlugId], [SlugNumber])
    VALUES
        ('c8e7f6a5-b9c0-4d1e-8f3a-4b5c6d7e8f61',
         N'Boxed Beef Cutout and Boxed Beef Cuts', N'MPR', N'Cattle',
         N'https://www.ams.usda.gov/mnreports/ams_2458.htm',
         NULL, N'Daily', '2001-04-02', N'Active',
         '2024-01-01T00:00:00+00:00',
         N'system@seaboardfoods.com', N'System Import',
         N'LM_XB459', N'2458');
END

-- Row 6 — National Weekly Direct Slaughter Cattle
IF NOT EXISTS (SELECT 1 FROM [dbo].[UsdaReports] WHERE [ReportName] = N'National Weekly Direct Slaughter Cattle')
BEGIN
    INSERT INTO [dbo].[UsdaReports]
        ([ReportId], [ReportName], [ReportProgram], [UsdaCategory], [SourceUrl],
         [Description], [Frequency], [DataStartDate], [Status],
         [AddedDate], [AddedByUpn], [AddedByDisplayName], [SlugId], [SlugNumber])
    VALUES
        ('d9f8a7b6-c0d1-4e2f-8a4b-5c6d7e8f9062',
         N'National Weekly Direct Slaughter Cattle', N'MPR', N'Cattle',
         N'https://www.ams.usda.gov/mnreports/ams_2468.htm',
         NULL, N'Weekly', '2001-04-02', N'Active',
         '2024-01-01T00:00:00+00:00',
         N'system@seaboardfoods.com', N'System Import',
         N'LM_CT152', N'2468');
END

-- Row 7 — Weekly Lamb and Mutton Summary
IF NOT EXISTS (SELECT 1 FROM [dbo].[UsdaReports] WHERE [ReportName] = N'Weekly Lamb and Mutton Summary')
BEGIN
    INSERT INTO [dbo].[UsdaReports]
        ([ReportId], [ReportName], [ReportProgram], [UsdaCategory], [SourceUrl],
         [Description], [Frequency], [DataStartDate], [Status],
         [AddedDate], [AddedByUpn], [AddedByDisplayName], [SlugId], [SlugNumber])
    VALUES
        ('ea09b8c7-d1e2-4f3a-8b5c-6d7e8f900163',
         N'Weekly Lamb and Mutton Summary', N'MPR', N'Sheep',
         N'https://www.ams.usda.gov/mnreports/ams_2477.htm',
         NULL, N'Weekly', '2001-04-02', N'Active',
         '2024-01-01T00:00:00+00:00',
         N'system@seaboardfoods.com', N'System Import',
         N'LM_LM350', N'2477');
END

-- Row 8 — National Carlot Beef Report
IF NOT EXISTS (SELECT 1 FROM [dbo].[UsdaReports] WHERE [ReportName] = N'National Carlot Beef Report')
BEGIN
    INSERT INTO [dbo].[UsdaReports]
        ([ReportId], [ReportName], [ReportProgram], [UsdaCategory], [SourceUrl],
         [Description], [Frequency], [DataStartDate], [Status],
         [AddedDate], [AddedByUpn], [AddedByDisplayName], [SlugId], [SlugNumber])
    VALUES
        ('fb1ac9d8-e2f3-4a4b-8c6d-7e8f90011264',
         N'National Carlot Beef Report', N'MPR', N'Cattle',
         N'https://www.ams.usda.gov/mnreports/ams_2459.htm',
         NULL, N'Daily', '2001-04-02', N'Active',
         '2024-01-01T00:00:00+00:00',
         N'system@seaboardfoods.com', N'System Import',
         N'LM_CT154', N'2459');
END

-- Row 9 — Cattle on Feed State Report
IF NOT EXISTS (SELECT 1 FROM [dbo].[UsdaReports] WHERE [ReportName] = N'Cattle on Feed State Report')
BEGIN
    INSERT INTO [dbo].[UsdaReports]
        ([ReportId], [ReportName], [ReportProgram], [UsdaCategory], [SourceUrl],
         [Description], [Frequency], [DataStartDate], [Status],
         [AddedDate], [AddedByUpn], [AddedByDisplayName], [SlugId], [SlugNumber])
    VALUES
        ('0c2bdae9-f3a4-4b5c-8d7e-8f9001122365',
         N'Cattle on Feed State Report', N'MPR', N'Cattle',
         N'https://www.ams.usda.gov/mnreports/ams_2461.htm',
         NULL, N'Monthly', '2001-04-02', N'Active',
         '2024-01-01T00:00:00+00:00',
         N'system@seaboardfoods.com', N'System Import',
         N'LM_CT160', N'2461');
END

-- Row 10 — Direct Cattle Market Report
IF NOT EXISTS (SELECT 1 FROM [dbo].[UsdaReports] WHERE [ReportName] = N'Direct Cattle Market Report')
BEGIN
    INSERT INTO [dbo].[UsdaReports]
        ([ReportId], [ReportName], [ReportProgram], [UsdaCategory], [SourceUrl],
         [Description], [Frequency], [DataStartDate], [Status],
         [AddedDate], [AddedByUpn], [AddedByDisplayName], [SlugId], [SlugNumber])
    VALUES
        ('1d3cebfa-0405-4c6d-8e8f-900112233466',
         N'Direct Cattle Market Report', N'MPR', N'Cattle',
         N'https://www.ams.usda.gov/mnreports/ams_2463.htm',
         NULL, N'Daily', '2001-04-02', N'Active',
         '2024-01-01T00:00:00+00:00',
         N'system@seaboardfoods.com', N'System Import',
         N'LM_CT155', N'2463');
END

-- Row 11 — National Weekly Feeder and Stocker Cattle Summary
IF NOT EXISTS (SELECT 1 FROM [dbo].[UsdaReports] WHERE [ReportName] = N'National Weekly Feeder and Stocker Cattle Summary')
BEGIN
    INSERT INTO [dbo].[UsdaReports]
        ([ReportId], [ReportName], [ReportProgram], [UsdaCategory], [SourceUrl],
         [Description], [Frequency], [DataStartDate], [Status],
         [AddedDate], [AddedByUpn], [AddedByDisplayName], [SlugId], [SlugNumber])
    VALUES
        ('2e4dfcab-1516-4d7e-8f90-011223344567',
         N'National Weekly Feeder and Stocker Cattle Summary', N'MPR', N'Cattle',
         N'https://www.ams.usda.gov/mnreports/ams_2469.htm',
         NULL, N'Weekly', '2001-04-02', N'Active',
         '2024-01-01T00:00:00+00:00',
         N'system@seaboardfoods.com', N'System Import',
         N'LM_CT156', N'2469');
END

-- Row 12 — Weekly Comprehensive Cattle Report
IF NOT EXISTS (SELECT 1 FROM [dbo].[UsdaReports] WHERE [ReportName] = N'Weekly Comprehensive Cattle Report')
BEGIN
    INSERT INTO [dbo].[UsdaReports]
        ([ReportId], [ReportName], [ReportProgram], [UsdaCategory], [SourceUrl],
         [Description], [Frequency], [DataStartDate], [Status],
         [AddedDate], [AddedByUpn], [AddedByDisplayName], [SlugId], [SlugNumber])
    VALUES
        ('3f5e0dbc-2627-4e8f-8001-122334455668',
         N'Weekly Comprehensive Cattle Report', N'MPR', N'Cattle',
         N'https://www.ams.usda.gov/mnreports/ams_2460.htm',
         NULL, N'Weekly', '2001-04-02', N'Active',
         '2024-01-01T00:00:00+00:00',
         N'system@seaboardfoods.com', N'System Import',
         N'LM_CT157', N'2460');
END

-- Row 13 — Pork Cut-Out and Pork Cuts
IF NOT EXISTS (SELECT 1 FROM [dbo].[UsdaReports] WHERE [ReportName] = N'Pork Cut-Out and Pork Cuts')
BEGIN
    INSERT INTO [dbo].[UsdaReports]
        ([ReportId], [ReportName], [ReportProgram], [UsdaCategory], [SourceUrl],
         [Description], [Frequency], [DataStartDate], [Status],
         [AddedDate], [AddedByUpn], [AddedByDisplayName], [SlugId], [SlugNumber])
    VALUES
        ('405f1ecd-3738-4f90-8112-233445566769',
         N'Pork Cut-Out and Pork Cuts', N'MPR', N'Swine',
         N'https://www.ams.usda.gov/mnreports/ams_2476.htm',
         NULL, N'Daily', '2001-04-02', N'Active',
         '2024-01-01T00:00:00+00:00',
         N'system@seaboardfoods.com', N'System Import',
         N'LM_PK602', N'2476');
END
