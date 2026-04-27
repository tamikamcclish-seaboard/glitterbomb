// =============================================================================
// sql.bicep — Azure SQL Server + Database (Serverless GP_S_Gen5_2)
//
// Security: Entra ID-only authentication (azureADOnlyAuthentication: true).
// No SQL admin password anywhere. App Service MI granted db_datareader +
// db_datawriter via T-SQL post-deploy (see infra/README.md).
// =============================================================================

param location string
param sqlServerName string
param sqlDatabaseName string

@description('Object ID of the Entra ID user or service principal to set as SQL admin.')
param sqlAdminObjectId string

@description('Display name of the Entra ID user or service principal used as SQL admin.')
param sqlAdminLogin string

param logAnalyticsWorkspaceId string

resource sqlServer 'Microsoft.Sql/servers@2023-05-01-preview' = {
  name: sqlServerName
  location: location
  properties: {
    // Entra ID-only authentication — SQL logins and passwords are disabled.
    administrators: {
      administratorType: 'ActiveDirectory'
      azureADOnlyAuthentication: true
      login: sqlAdminLogin
      // Change principalType to 'Application' if the deploying identity is a service principal.
      principalType: 'User'
      sid: sqlAdminObjectId
      tenantId: tenant().tenantId
    }
    publicNetworkAccess: 'Enabled'
    minimalTlsVersion: '1.2'
    restrictOutboundNetworkAccess: 'Disabled'
  }
}

// Allow Azure services to reach the SQL server (0.0.0.0 → 0.0.0.0 is the Azure-internal sentinel).
resource allowAzureServices 'Microsoft.Sql/servers/firewallRules@2023-05-01-preview' = {
  parent: sqlServer
  name: 'AllowAllAzureServices'
  properties: {
    startIpAddress: '0.0.0.0'
    endIpAddress: '0.0.0.0'
  }
}

// General Purpose Serverless, Gen5, 2 vCores max, auto-pause after 60 minutes idle.
resource sqlDatabase 'Microsoft.Sql/servers/databases@2023-05-01-preview' = {
  parent: sqlServer
  name: sqlDatabaseName
  location: location
  sku: {
    name: 'GP_S_Gen5'
    tier: 'GeneralPurpose'
    family: 'Gen5'
    capacity: 2
  }
  properties: {
    maxSizeBytes: 34359738368 // 32 GB
    autoPauseDelay: 60       // minutes of inactivity before auto-pause
    minCapacity: json('0.5') // minimum vCores when running
    requestedBackupStorageRedundancy: 'Local'
    zoneRedundant: false
  }
}

// Server-level diagnostic settings (auditing events).
resource sqlServerDiagSettings 'Microsoft.Insights/diagnosticSettings@2021-05-01-preview' = {
  name: 'sql-server-diag'
  scope: sqlServer
  properties: {
    workspaceId: logAnalyticsWorkspaceId
    logs: [
      {
        categoryGroup: 'audit'
        enabled: true
      }
    ]
    metrics: []
  }
}

// Database-level diagnostic settings.
resource sqlDatabaseDiagSettings 'Microsoft.Insights/diagnosticSettings@2021-05-01-preview' = {
  name: 'sqldb-diag'
  scope: sqlDatabase
  properties: {
    workspaceId: logAnalyticsWorkspaceId
    logs: [
      {
        category: 'SQLInsights'
        enabled: true
      }
      {
        category: 'Errors'
        enabled: true
      }
      {
        category: 'DatabaseWaitStatistics'
        enabled: true
      }
      {
        category: 'QueryStoreRuntimeStatistics'
        enabled: true
      }
      {
        category: 'SQLSecurityAuditEvents'
        enabled: true
      }
    ]
    metrics: [
      {
        category: 'Basic'
        enabled: true
      }
    ]
  }
}

output sqlServerFqdn string = sqlServer.properties.fullyQualifiedDomainName
output sqlDatabaseName string = sqlDatabase.name
output connectionString string = 'Server=tcp:${sqlServer.properties.fullyQualifiedDomainName},1433;Database=${sqlDatabase.name};Authentication=Active Directory Managed Identity;Encrypt=True;'
