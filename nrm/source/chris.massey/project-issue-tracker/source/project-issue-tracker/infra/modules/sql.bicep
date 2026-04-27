// sql.bicep — Azure SQL Server (Entra-only auth) + SQL Database with short-term backup policy
// No SQL authentication; the Entra admin specified by sqlAdminLogin/sqlAdminObjectId has full control.

@description('Short environment name (dev or prod)')
param environmentName string

@description('Azure region for all resources')
param location string

@description('Login name for the Entra SQL administrator (display name or UPN)')
param sqlAdminLogin string

@description('Object ID of the Entra user or group that will be the SQL Entra admin')
@secure()
param sqlAdminObjectId string

@description('SQL Database SKU name (e.g. Standard S3 dev / GP_Gen5_2 prod)')
param sqlDatabaseSku string

@description('Enable zone redundancy on the SQL Database (false dev / true prod)')
param zoneRedundant bool

@description('Short-term backup retention in days (7 dev / 35 prod)')
param shortTermBackupRetentionDays int

@description('Resource ID of the Log Analytics Workspace for diagnostics')
param logAnalyticsId string

@description('Resource tags applied to all resources')
param tags object

// ─── SQL Server ───────────────────────────────────────────────────────────────

resource sqlServer 'Microsoft.Sql/servers@2023-05-01-preview' = {
  name: 'sql-pit-${environmentName}'
  location: location
  tags: tags
  properties: {
    administrators: {
      administratorType: 'ActiveDirectory'
      login: sqlAdminLogin
      sid: sqlAdminObjectId
      tenantId: tenant().tenantId
      azureADOnlyAuthentication: true
    }
    minimalTlsVersion: '1.2'
    publicNetworkAccess: 'Enabled'
  }
}

// ─── Firewall Rules ───────────────────────────────────────────────────────────
// AllowAzureServices: enables Azure-internal traffic (allows Azure services bypass).
// IMPORTANT: App Service outbound IPs must be added manually post-provision in dev.
//            Go to Azure Portal → SQL Server → Networking → Firewall rules.

resource allowAzureServices 'Microsoft.Sql/servers/firewallRules@2023-05-01-preview' = {
  parent: sqlServer
  name: 'AllowAzureServices'
  properties: {
    startIpAddress: '0.0.0.0'
    endIpAddress: '0.0.0.0'
  }
}

// ─── SQL Database ─────────────────────────────────────────────────────────────

resource sqlDatabase 'Microsoft.Sql/servers/databases@2023-05-01-preview' = {
  parent: sqlServer
  name: 'sqldb-pit-${environmentName}'
  location: location
  tags: tags
  sku: {
    name: sqlDatabaseSku
  }
  properties: {
    zoneRedundant: zoneRedundant
  }
}

// ─── Short-Term Backup Retention ──────────────────────────────────────────────

resource backupRetention 'Microsoft.Sql/servers/databases/backupShortTermRetentionPolicies@2023-05-01-preview' = {
  parent: sqlDatabase
  name: 'default'
  properties: {
    retentionDays: shortTermBackupRetentionDays
  }
}

// ─── Diagnostic Settings → LAW ───────────────────────────────────────────────

resource sqlDatabaseDiagnostics 'Microsoft.Insights/diagnosticSettings@2021-05-01-preview' = {
  name: 'sqldb-pit-${environmentName}-diag'
  scope: sqlDatabase
  properties: {
    workspaceId: logAnalyticsId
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
        category: 'Timeouts'
        enabled: true
      }
      {
        category: 'Blocks'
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

// ─── Outputs ────────────────────────────────────────────────────────────────

@description('Fully qualified domain name of the SQL Server')
output sqlServerFqdn string = sqlServer.properties.fullyQualifiedDomainName

@description('Name of the SQL Database')
output sqlDatabaseName string = sqlDatabase.name

@description('Resource ID of the SQL Server')
output sqlServerId string = sqlServer.id
