// modules/appservice.bicep
// App Service Plan (B1 Linux) + App Service (.NET 8)

@description('Environment name (dev or prod)')
param env string

@description('Azure region for all resources')
param location string

@description('Tags to apply to all resources')
param tags object = {}

@description('Application Insights connection string')
param appInsightsConnectionString string

@description('Log Analytics Workspace resource ID for diagnostic settings')
param logAnalyticsWorkspaceId string

@description('Key Vault URI for referencing secrets')
param keyVaultUri string

@description('Name of the MySQL connection string secret in Key Vault')
param mysqlConnectionStringSecretName string = 'MySqlConnectionString'

// ── App Service Plan ─────────────────────────────────────────────────
resource appServicePlan 'Microsoft.Web/serverfarms@2023-12-01' = {
  name: 'plan-guymon-visitor-${env}'
  location: location
  tags: tags
  kind: 'linux'
  sku: {
    name: 'B1'
    tier: 'Basic'
  }
  properties: {
    reserved: true // Required for Linux
  }
}

// ── App Service ──────────────────────────────────────────────────────
resource appService 'Microsoft.Web/sites@2023-12-01' = {
  name: 'app-guymon-visitor-${env}'
  location: location
  tags: tags
  kind: 'app,linux'
  identity: {
    type: 'SystemAssigned'
  }
  properties: {
    serverFarmId: appServicePlan.id
    httpsOnly: true
    siteConfig: {
      linuxFxVersion: 'DOTNETCORE|8.0'
      minTlsVersion: '1.2'
      ftpsState: 'Disabled'
      alwaysOn: true
      http20Enabled: true
      appSettings: [
        {
          name: 'APPLICATIONINSIGHTS_CONNECTION_STRING'
          value: appInsightsConnectionString
        }
        {
          name: 'ConnectionStrings__DefaultConnection'
          value: '@Microsoft.KeyVault(SecretUri=${keyVaultUri}secrets/${mysqlConnectionStringSecretName}/)'
        }
      ]
    }
  }
}

// ── Diagnostic Settings ──────────────────────────────────────────────
resource appServiceDiagnostics 'Microsoft.Insights/diagnosticSettings@2021-05-01-preview' = {
  name: 'diag-appservice'
  scope: appService
  properties: {
    workspaceId: logAnalyticsWorkspaceId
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
    ]
    metrics: [
      {
        category: 'AllMetrics'
        enabled: true
      }
    ]
  }
}

// ── Outputs ──────────────────────────────────────────────────────────
@description('App Service resource ID')
output appServiceId string = appService.id

@description('App Service default hostname')
output appServiceDefaultHostname string = appService.properties.defaultHostName

@description('App Service managed identity principal ID')
output appServicePrincipalId string = appService.identity.principalId

@description('App Service name')
output appServiceName string = appService.name
