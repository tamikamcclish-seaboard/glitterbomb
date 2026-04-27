// appService.bicep — App Service Plan (Linux) + App Service for the Project Issue Tracker .NET 8 API
// System-assigned managed identity; RBAC roles (Storage, Key Vault, OpenAI) assigned in main.bicep.

@description('Short environment name (dev or prod)')
param environmentName string

@description('Azure region for all resources')
param location string

@description('App Service Plan SKU name (B2 dev / P1v3 prod)')
param appServicePlanSku string

@description('Azure SQL connection string (managed-identity auth, no password)')
@secure()
param sqlConnectionString string

@description('Azure OpenAI endpoint URL')
param openAiEndpoint string

@description('Azure OpenAI deployment name')
param openAiDeploymentName string

@description('Name of the Key Vault (used to construct Key Vault reference app settings)')
param keyVaultName string

@description('URI of the Key Vault')
param keyVaultUri string

@description('Name of the Storage Account for blob attachments')
param blobAccountName string

@description('ASP.NET Core environment name (Development / Production)')
param aspnetcoreEnvironment string

@description('Allowed CORS origin (SWA hostname). Pass empty string on initial provision.')
param corsOrigin string

@description('Resource ID of the Log Analytics Workspace for diagnostics')
param logAnalyticsId string

@description('Resource tags applied to all resources')
param tags object

// ─── App Service Plan (Linux) ─────────────────────────────────────────────────

resource appServicePlan 'Microsoft.Web/serverfarms@2023-01-01' = {
  name: 'asp-pit-${environmentName}'
  location: location
  tags: tags
  kind: 'linux'
  sku: {
    name: appServicePlanSku
  }
  properties: {
    reserved: true
  }
}

// ─── App Service ──────────────────────────────────────────────────────────────

resource appService 'Microsoft.Web/sites@2023-01-01' = {
  name: 'app-pit-${environmentName}'
  location: location
  tags: tags
  identity: {
    type: 'SystemAssigned'
  }
  properties: {
    serverFarmId: appServicePlan.id
    httpsOnly: true
    siteConfig: {
      minTlsVersion: '1.2'
      healthCheckPath: '/health'
      netFrameworkVersion: 'v8.0'
      linuxFxVersion: 'DOTNETCORE|8.0'
      appSettings: [
        {
          name: 'APPLICATIONINSIGHTS_CONNECTION_STRING'
          value: '@Microsoft.KeyVault(VaultName=${keyVaultName};SecretName=AppInsightsConnectionString)'
        }
        {
          name: 'ApplicationInsightsAgent_EXTENSION_VERSION'
          value: '~3'
        }
        {
          name: 'AZURE_SQL_CONNECTION_STRING'
          value: sqlConnectionString
        }
        {
          name: 'AZURE_OPENAI_ENDPOINT'
          value: openAiEndpoint
        }
        {
          name: 'AZURE_OPENAI_DEPLOYMENT_NAME'
          value: openAiDeploymentName
        }
        {
          name: 'AZURE_OPENAI_API_KEY'
          value: '@Microsoft.KeyVault(VaultName=${keyVaultName};SecretName=AzureOpenAiApiKey)'
        }
        {
          name: 'KEY_VAULT_URI'
          value: keyVaultUri
        }
        {
          name: 'BLOB_ACCOUNT_NAME'
          value: blobAccountName
        }
        {
          name: 'BLOB_CONTAINER_NAME'
          value: 'attachments'
        }
        {
          name: 'ASPNETCORE_ENVIRONMENT'
          value: aspnetcoreEnvironment
        }
        {
          name: 'CORS_ORIGINS'
          value: corsOrigin
        }
      ]
      cors: {
        allowedOrigins: corsOrigin != '' ? [corsOrigin] : []
      }
    }
  }
}

// ─── Diagnostic Settings → LAW ───────────────────────────────────────────────

resource appServiceDiagnostics 'Microsoft.Insights/diagnosticSettings@2021-05-01-preview' = {
  name: 'app-pit-${environmentName}-diag'
  scope: appService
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
    ]
    metrics: [
      {
        category: 'AllMetrics'
        enabled: true
      }
    ]
  }
}

// ─── Outputs ────────────────────────────────────────────────────────────────

@description('Resource ID of the App Service')
output appServiceId string = appService.id

@description('Name of the App Service')
output appServiceName string = appService.name

@description('Principal ID of the App Service system-assigned managed identity')
output appServicePrincipalId string = appService.identity.principalId

@description('Default hostname of the App Service')
output appServiceDefaultHostname string = appService.properties.defaultHostName
