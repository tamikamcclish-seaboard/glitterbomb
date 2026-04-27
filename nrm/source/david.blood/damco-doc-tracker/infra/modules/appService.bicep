// Module: appService.bicep
// Provisions App Service Plan (B1 Linux) + App Service with managed identity

@description('Azure region for all resources')
param location string

@description('Base name for resource naming')
param baseName string

@description('Environment tag (dev, prod)')
param environment string

@description('Tags to apply to all resources')
param tags object

@description('Application Insights connection string')
param appInsightsConnectionString string

@description('Key Vault name for secret references')
param keyVaultName string

// --- App Service Plan (B1 Linux) ---
resource appServicePlan 'Microsoft.Web/serverfarms@2023-12-01' = {
  name: 'asp-${baseName}'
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

// --- App Service ---
resource appService 'Microsoft.Web/sites@2023-12-01' = {
  name: 'app-${baseName}-api'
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
      http20Enabled: true
      appSettings: [
        {
          name: 'APPLICATIONINSIGHTS_CONNECTION_STRING'
          value: appInsightsConnectionString
        }
        {
          name: 'ASPNETCORE_ENVIRONMENT'
          value: environment == 'prod' ? 'Production' : 'Development'
        }
        {
          name: 'KeyVaultName'
          value: keyVaultName
        }
      ]
    }
  }
}

// --- Outputs ---
@description('App Service resource ID')
output appServiceId string = appService.id

@description('App Service name')
output appServiceName string = appService.name

@description('App Service default hostname')
output appServiceHostName string = appService.properties.defaultHostName

@description('App Service managed identity principal ID')
output appServicePrincipalId string = appService.identity.principalId

@description('App Service outbound IP addresses (comma-separated)')
output appServiceOutboundIps string = appService.properties.outboundIpAddresses

@description('App Service Plan resource ID')
output appServicePlanId string = appServicePlan.id
