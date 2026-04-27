// ──────────────────────────────────────────────────────────────
// Module: Storage Account (Standard LRS)
// Blob cache for Ivanti dashboard data + Functions runtime storage
// ──────────────────────────────────────────────────────────────

@minLength(3)
param namePrefix string
param environment string
param location string
param tags object = {}
param blobContainerName string = 'ivanti-dashboard-cache'

// Storage account names: lowercase alphanumeric only, 3-24 chars
var storageAccountName = 'st${replace(namePrefix, '-', '')}${environment}'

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

resource blobServices 'Microsoft.Storage/storageAccounts/blobServices@2023-05-01' = {
  parent: storageAccount
  name: 'default'
}

resource blobContainer 'Microsoft.Storage/storageAccounts/blobServices/containers@2023-05-01' = {
  parent: blobServices
  name: blobContainerName
  properties: {
    publicAccess: 'None'
  }
}

output id string = storageAccount.id
output name string = storageAccount.name
#disable-next-line outputs-should-not-contain-secrets
output connectionString string = 'DefaultEndpointsProtocol=https;AccountName=${storageAccount.name};EndpointSuffix=${az.environment().suffixes.storage};AccountKey=${storageAccount.listKeys().keys[0].value}'
