metadata description = 'App Service + Plan module for Farm Purchase Request .NET 8 API.'

// Parameters
@description('Location for the App Service resources.')
param location string

@description('Base name for the App Service.')
param appName string

@description('Base name for the App Service Plan.')
param planName string

@description('SKU name for the App Service Plan.')
param skuName string = 'B1'

@description('SQL Server connection string for the API.')
@secure()
param sqlConnectionString string = ''

@description('Tags to apply to resources.')
param tags object = {}

// App Service Plan
resource appServicePlan 'Microsoft.Web/serverfarms@2023-12-01' = {
  name: planName
  location: location
  tags: tags
  sku: {
    name: skuName
  }
  properties: {
    reserved: false // Windows
  }
}

// App Service
resource appService 'Microsoft.Web/sites@2023-12-01' = {
  name: appName
  location: location
  tags: tags
  identity: {
    type: 'SystemAssigned'
  }
  properties: {
    serverFarmId: appServicePlan.id
    httpsOnly: true
    siteConfig: {
      netFrameworkVersion: 'v8.0'
      minTlsVersion: '1.2'
      ftpsState: 'Disabled'
      http20Enabled: true
      appSettings: [
        {
          name: 'ASPNETCORE_ENVIRONMENT'
          value: 'Production'
        }
      ]
      connectionStrings: !empty(sqlConnectionString) ? [
        {
          name: 'DefaultConnection'
          connectionString: sqlConnectionString
          type: 'SQLAzure'
        }
      ] : []
    }
  }
}

// Diagnostic settings placeholder ΓÇö App Insights can be wired here
// when an Application Insights workspace is provisioned.

// Outputs
@description('App Service resource ID.')
output id string = appService.id

@description('App Service default hostname.')
output defaultHostname string = appService.properties.defaultHostName

@description('App Service name.')
output name string = appService.name

@description('App Service principal ID (managed identity).')
output principalId string = appService.identity.principalId
