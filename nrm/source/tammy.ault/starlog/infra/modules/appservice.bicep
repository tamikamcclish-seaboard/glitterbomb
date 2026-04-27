// ---------------------------------------------------------------------------
// Module: appservice.bicep
// Purpose: App Service Plan (B1) + Web App (.NET 8, Linux)
// ---------------------------------------------------------------------------

@description('Name of the App Service (web app).')
param appName string

@description('Name of the App Service Plan.')
param planName string

@description('Azure region for the resources.')
param location string

@description('Tags to apply to all resources.')
param tags object

@description('Application Insights connection string.')
param appInsightsConnectionString string

@description('Name of the Key Vault for secret references.')
param keyVaultName string

// --- App Service Plan (B1 Linux) ---
resource plan 'Microsoft.Web/serverfarms@2023-12-01' = {
  name: planName
  location: location
  tags: tags
  kind: 'linux'
  sku: {
    name: 'B1'
    tier: 'Basic'
  }
  properties: {
    reserved: true
  }
}

// --- Web App (.NET 8) ---
resource app 'Microsoft.Web/sites@2023-12-01' = {
  name: appName
  location: location
  tags: tags
  kind: 'app,linux'
  identity: {
    type: 'SystemAssigned'
  }
  properties: {
    serverFarmId: plan.id
    httpsOnly: true
    siteConfig: {
      linuxFxVersion: 'DOTNETCORE|8.0'
      minTlsVersion: '1.2'
      ftpsState: 'Disabled'
      alwaysOn: true
      healthCheckPath: '/api/health'
      appSettings: [
        {
          name: 'APPLICATIONINSIGHTS_CONNECTION_STRING'
          value: appInsightsConnectionString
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
@description('App Service system-assigned managed identity principal ID.')
output principalId string = app.identity.principalId

@description('App Service default hostname.')
output defaultHostName string = app.properties.defaultHostName

@description('App Service resource ID.')
output id string = app.id

@description('App Service name.')
output name string = app.name
