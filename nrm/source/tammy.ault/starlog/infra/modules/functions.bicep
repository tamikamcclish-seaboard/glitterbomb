// ---------------------------------------------------------------------------
// Module: functions.bicep
// Purpose: Azure Functions App (Consumption, .NET 8 isolated worker)
//          Includes Storage Account for Functions runtime
// ---------------------------------------------------------------------------

@description('Name of the Azure Functions app.')
param functionAppName string

@description('Name of the storage account for Functions runtime.')
param storageAccountName string

@description('Azure region for the resources.')
param location string

@description('Tags to apply to all resources.')
param tags object

@description('Application Insights connection string.')
param appInsightsConnectionString string

@description('Name of the Key Vault for secret references.')
param keyVaultName string

// --- Storage Account (required by Functions runtime) ---
resource storageAccount 'Microsoft.Storage/storageAccounts@2023-05-01' = {
  name: storageAccountName
  location: location
  tags: tags
  kind: 'StorageV2'
  sku: {
    name: 'Standard_LRS'
  }
  properties: {
    supportsHttpsTrafficOnly: true
    minimumTlsVersion: 'TLS1_2'
    allowBlobPublicAccess: false
  }
}

// --- Consumption Hosting Plan (Linux) ---
resource hostingPlan 'Microsoft.Web/serverfarms@2023-12-01' = {
  name: 'plan-${functionAppName}'
  location: location
  tags: tags
  kind: 'functionapp'
  sku: {
    name: 'Y1'
    tier: 'Dynamic'
  }
  properties: {
    reserved: true
  }
}

// --- Functions App (.NET 8 isolated worker) ---
resource functionApp 'Microsoft.Web/sites@2023-12-01' = {
  name: functionAppName
  location: location
  tags: tags
  kind: 'functionapp,linux'
  identity: {
    type: 'SystemAssigned'
  }
  properties: {
    serverFarmId: hostingPlan.id
    httpsOnly: true
    siteConfig: {
      linuxFxVersion: 'DOTNET-ISOLATED|8.0'
      minTlsVersion: '1.2'
      ftpsState: 'Disabled'
      appSettings: [
        {
          name: 'AzureWebJobsStorage'
          value: 'DefaultEndpointsProtocol=https;AccountName=${storageAccount.name};EndpointSuffix=${environment().suffixes.storage};AccountKey=${storageAccount.listKeys().keys[0].value}'
        }
        {
          name: 'WEBSITE_CONTENTAZUREFILECONNECTIONSTRING'
          value: 'DefaultEndpointsProtocol=https;AccountName=${storageAccount.name};EndpointSuffix=${environment().suffixes.storage};AccountKey=${storageAccount.listKeys().keys[0].value}'
        }
        {
          name: 'WEBSITE_CONTENTSHARE'
          value: functionAppName
        }
        {
          name: 'FUNCTIONS_EXTENSION_VERSION'
          value: '~4'
        }
        {
          name: 'FUNCTIONS_WORKER_RUNTIME'
          value: 'dotnet-isolated'
        }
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
@description('Functions app system-assigned managed identity principal ID.')
output principalId string = functionApp.identity.principalId

@description('Functions app default hostname.')
output defaultHostName string = functionApp.properties.defaultHostName

@description('Functions app resource ID.')
output id string = functionApp.id

@description('Functions app name.')
output name string = functionApp.name
