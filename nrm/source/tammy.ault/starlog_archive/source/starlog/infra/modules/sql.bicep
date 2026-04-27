// ---------------------------------------------------------------------------
// Module: sql.bicep
// Purpose: Azure SQL Server (Entra-only auth) + Database (S0)
// ---------------------------------------------------------------------------

@description('Name of the Azure SQL Server.')
param serverName string

@description('Name of the SQL Database.')
param databaseName string

@description('Azure region for the resources.')
param location string

@description('Tags to apply to all resources.')
param tags object

@description('Entra ID object ID of the SQL administrator.')
param adminObjectId string

@description('Login name of the Entra ID SQL administrator.')
param adminLoginName string

// --- SQL Server (Entra-only authentication) ---
resource sqlServer 'Microsoft.Sql/servers@2023-08-01-preview' = {
  name: serverName
  location: location
  tags: tags
  properties: {
    administrators: {
      administratorType: 'ActiveDirectory'
      login: adminLoginName
      sid: adminObjectId
      tenantId: subscription().tenantId
      azureADOnlyAuthentication: true
    }
    minimalTlsVersion: '1.2'
  }
}

// --- Firewall: Allow Azure Services ---
resource firewallAllowAzure 'Microsoft.Sql/servers/firewallRules@2023-08-01-preview' = {
  parent: sqlServer
  name: 'AllowAzureServices'
  properties: {
    startIpAddress: '0.0.0.0'
    endIpAddress: '0.0.0.0'
  }
}

// --- SQL Database (S0 Standard tier) ---
resource database 'Microsoft.Sql/servers/databases@2023-08-01-preview' = {
  parent: sqlServer
  name: databaseName
  location: location
  tags: tags
  sku: {
    name: 'S0'
    tier: 'Standard'
  }
  properties: {
    collation: 'SQL_Latin1_General_CP1_CI_AS'
    maxSizeBytes: 268435456000
    catalogCollation: 'SQL_Latin1_General_CP1_CI_AS'
  }
}

// --- Long-Term Backup Retention (3 years per NFR-07) ---
resource backupPolicy 'Microsoft.Sql/servers/databases/backupLongTermRetentionPolicies@2023-08-01-preview' = {
  parent: database
  name: 'default'
  properties: {
    weeklyRetention: 'P156W'
  }
}

// --- Outputs ---
@description('SQL Server fully qualified domain name.')
output serverFqdn string = sqlServer.properties.fullyQualifiedDomainName

@description('SQL Database name.')
output databaseName string = database.name

@description('SQL Server resource ID.')
output serverId string = sqlServer.id
