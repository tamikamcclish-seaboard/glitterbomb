-- Farm Purchase Request ΓÇö Schema
-- Creates tables for LocalDB (dev) and Azure SQL (prod)

IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'Categories')
BEGIN
    CREATE TABLE Categories (
        Id          INT IDENTITY(1,1) PRIMARY KEY,
        Name        NVARCHAR(100) NOT NULL UNIQUE,
        Icon        NVARCHAR(50) NOT NULL,
        SortOrder   INT NOT NULL DEFAULT 0
    );
END

IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'CatalogItems')
BEGIN
    CREATE TABLE CatalogItems (
        Id              INT IDENTITY(1,1) PRIMARY KEY,
        Name            NVARCHAR(200) NOT NULL,
        Description     NVARCHAR(MAX),
        CategoryId      INT NOT NULL,
        ImageUrl        NVARCHAR(500),
        AllowedFarmTypes NVARCHAR(200) NULL,
        AllowedFarmSizes NVARCHAR(200) NULL,
        IsActive        BIT NOT NULL DEFAULT 1,
        CreatedAt       DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
        UpdatedAt       DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
        FOREIGN KEY (CategoryId) REFERENCES Categories(Id)
    );
END

-- Add farm eligibility columns if missing (migration for existing DBs)
IF EXISTS (SELECT * FROM sys.tables WHERE name = 'CatalogItems')
   AND NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('CatalogItems') AND name = 'AllowedFarmTypes')
BEGIN
    ALTER TABLE CatalogItems ADD AllowedFarmTypes NVARCHAR(200) NULL;
    ALTER TABLE CatalogItems ADD AllowedFarmSizes NVARCHAR(200) NULL;
END

-- Rename MinFarmSize -> AllowedFarmSizes (migration for existing DBs)
IF EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('CatalogItems') AND name = 'MinFarmSize')
BEGIN
    IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('CatalogItems') AND name = 'AllowedFarmSizes')
        ALTER TABLE CatalogItems ADD AllowedFarmSizes NVARCHAR(200) NULL;
    -- Dynamic SQL to avoid compile-time validation of MinFarmSize column
    EXEC(N'UPDATE CatalogItems SET AllowedFarmSizes = CASE MinFarmSize
        WHEN ''Small'' THEN ''Small''
        WHEN ''Medium'' THEN ''Small,Medium''
        WHEN ''Large'' THEN ''Small,Medium,Large''
        ELSE MinFarmSize END
    WHERE MinFarmSize IS NOT NULL AND AllowedFarmSizes IS NULL');
    ALTER TABLE CatalogItems DROP COLUMN MinFarmSize;
END

-- Ensure AllowedFarmSizes exists even if AllowedFarmTypes was added separately
IF EXISTS (SELECT * FROM sys.tables WHERE name = 'CatalogItems')
   AND NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('CatalogItems') AND name = 'AllowedFarmSizes')
BEGIN
    ALTER TABLE CatalogItems ADD AllowedFarmSizes NVARCHAR(200) NULL;
END

IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'PurchaseRequests')
BEGIN
    CREATE TABLE PurchaseRequests (
        Id              INT IDENTITY(1,1) PRIMARY KEY,
        SubmitterId     NVARCHAR(100) NOT NULL,
        SubmitterName   NVARCHAR(200) NOT NULL,
        SubmitterEmail  NVARCHAR(200) NOT NULL,
        Status          NVARCHAR(20) NOT NULL DEFAULT 'pending' CHECK (Status IN ('pending','received')),
        SubmittedAt     DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
        ReceivedAt      DATETIME2 NULL
    );
END

IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'RequestLineItems')
BEGIN
    CREATE TABLE RequestLineItems (
        Id          INT IDENTITY(1,1) PRIMARY KEY,
        RequestId   INT NOT NULL,
        ItemId      INT NOT NULL,
        ItemName    NVARCHAR(200) NOT NULL,
        Quantity    INT NOT NULL,
        FOREIGN KEY (RequestId) REFERENCES PurchaseRequests(Id),
        FOREIGN KEY (ItemId) REFERENCES CatalogItems(Id)
    );
END
