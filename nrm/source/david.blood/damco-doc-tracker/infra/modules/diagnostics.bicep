// Module: diagnostics.bicep
// Configures diagnostic settings for all resources → Log Analytics Workspace

@description('Log Analytics Workspace resource ID')
param logAnalyticsId string

@description('App Service name')
param appServiceName string

@description('MySQL Flexible Server name')
param mysqlServerName string

@description('Key Vault name')
param keyVaultName string

// --- App Service Diagnostic Settings ---
resource appServiceDiag 'Microsoft.Insights/diagnosticSettings@2021-05-01-preview' = {
  name: '${appServiceName}-diag'
  scope: appServiceRef
  properties: {
    workspaceId: logAnalyticsId
    logs: [
      {
        category: 'AppServiceHTTPLogs'
        enabled: true
      }
      {
        category: 'AppServiceConsoleLogs'
        enabled: true
      }
      {
        category: 'AppServiceAppLogs'
        enabled: true
      }
      {
        category: 'AppServicePlatformLogs'
        enabled: true
      }
    ]
    metrics: [
      {
        category: 'AllMetrics'
        enabled: true
      }
    ]
  }
}

resource appServiceRef 'Microsoft.Web/sites@2023-12-01' existing = {
  name: appServiceName
}

// --- MySQL Diagnostic Settings ---
resource mysqlDiag 'Microsoft.Insights/diagnosticSettings@2021-05-01-preview' = {
  name: '${mysqlServerName}-diag'
  scope: mysqlServerRef
  properties: {
    workspaceId: logAnalyticsId
    logs: [
      {
        category: 'MySqlSlowLogs'
        enabled: true
      }
      {
        category: 'MySqlAuditLogs'
        enabled: true
      }
    ]
    metrics: [
      {
        category: 'AllMetrics'
        enabled: true
      }
    ]
  }
}

resource mysqlServerRef 'Microsoft.DBforMySQL/flexibleServers@2023-12-30' existing = {
  name: mysqlServerName
}

// --- Key Vault Diagnostic Settings ---
resource keyVaultDiag 'Microsoft.Insights/diagnosticSettings@2021-05-01-preview' = {
  name: '${keyVaultName}-diag'
  scope: keyVaultRef
  properties: {
    workspaceId: logAnalyticsId
    logs: [
      {
        category: 'AuditEvent'
        enabled: true
      }
    ]
    metrics: [
      {
        category: 'AllMetrics'
        enabled: true
      }
    ]
  }
}

resource keyVaultRef 'Microsoft.KeyVault/vaults@2023-07-01' existing = {
  name: keyVaultName
}
