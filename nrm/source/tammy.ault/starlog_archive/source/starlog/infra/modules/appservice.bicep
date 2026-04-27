// ---------------------------------------------------------------------------
// Module: appservice.bicep
// Purpose: Web App (.NET 8, Windows) on shared plan
// ---------------------------------------------------------------------------

@description('Name of the App Service (web app).')
param appName string

@description('Resource ID of the shared App Service Plan.')
param planId string

@description('Azure region for the resources.')
param location string

@description('Tags to apply to all resources.')
param tags object

@description('Application Insights connection string.')
param appInsightsConnectionString string

@description('Name of the Key Vault for secret references.')
param keyVaultName string

// --- Web App (.NET 8) ---
resource app 'Microsoft.Web/sites@2023-12-01' = {
  name: appName
  location: location
  tags: tags
  kind: 'app'
  identity: {
    type: 'SystemAssigned'
  }
  properties: {
    serverFarmId: planId
    httpsOnly: true
    siteConfig: {
      netFrameworkVersion: 'v8.0'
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
