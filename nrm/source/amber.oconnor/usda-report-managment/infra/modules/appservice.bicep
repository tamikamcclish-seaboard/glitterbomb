// =============================================================================
// appservice.bicep — App Service Plan (B2, Linux) + App Service (.NET 8)
//
// Security:
//   - System-assigned Managed Identity for Key Vault + SQL access
//   - HTTPS-only enforced; TLS 1.2 minimum; FTPS disabled
//   - SQL connection string and CORS origins read from Key Vault at runtime
//   - No secrets stored directly in app settings
// =============================================================================

param location string
param appServicePlanName string
param appServiceName string

@description('Key Vault vault URI (e.g. https://kv-name.vault.azure.net/). Used to build Key Vault reference app settings.')
param keyVaultUri string

param appInsightsInstrumentationKey string
param logAnalyticsWorkspaceId string

@allowed(['Development', 'Staging', 'Production'])
param aspNetCoreEnvironment string

// ---------------------------------------------------------------------------
// App Service Plan — B2 Linux
// ---------------------------------------------------------------------------
resource appServicePlan 'Microsoft.Web/serverfarms@2023-01-01' = {
  name: appServicePlanName
  location: location
  kind: 'linux'
  sku: {
    name: 'B2'
    tier: 'Basic'
    size: 'B2'
    family: 'B'
    capacity: 1
  }
  properties: {
    reserved: true // Required for Linux plans
  }
}

// ---------------------------------------------------------------------------
// App Service — .NET 8, System-Assigned MI, Key Vault references
// ---------------------------------------------------------------------------
resource appService 'Microsoft.Web/sites@2023-01-01' = {
  name: appServiceName
  location: location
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
      http20Enabled: true
      alwaysOn: true
      appSettings: [
        {
          name: 'WEBSITE_RUN_FROM_PACKAGE'
          value: '1'
        }
        {
          name: 'ASPNETCORE_ENVIRONMENT'
          value: aspNetCoreEnvironment
        }
        {
          name: 'APPINSIGHTS_INSTRUMENTATIONKEY'
          value: appInsightsInstrumentationKey
        }
        // Key Vault references — resolved at runtime by the App Service MI.
        // Key Vault Secrets User role must be assigned before these resolve.
        {
          name: 'SqlConnectionString'
          value: '@Microsoft.KeyVault(SecretUri=${keyVaultUri}secrets/SqlConnectionString/)'
        }
        {
          name: 'CorsAllowedOrigins'
          value: '@Microsoft.KeyVault(SecretUri=${keyVaultUri}secrets/CorsAllowedOrigins/)'
        }
        {
          name: 'FabricWorkspaceGuid'
          value: '@Microsoft.KeyVault(SecretUri=${keyVaultUri}secrets/FabricWorkspaceGuid/)'
        }
        {
          name: 'FabricNotebookId'
          value: '@Microsoft.KeyVault(SecretUri=${keyVaultUri}secrets/FabricNotebookId/)'
        }
      ]
    }
  }
}

// ---------------------------------------------------------------------------
// Diagnostic settings — App Service logs → Log Analytics
// ---------------------------------------------------------------------------
resource appServiceDiagSettings 'Microsoft.Insights/diagnosticSettings@2021-05-01-preview' = {
  name: 'appservice-diag'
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
      {
        category: 'AppServiceAuditLogs'
        enabled: true
      }
      {
        category: 'AppServiceIPSecAuditLogs'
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

output appServicePrincipalId string = appService.identity.principalId
output appServiceDefaultHostname string = appService.properties.defaultHostName
output appServiceId string = appService.id
