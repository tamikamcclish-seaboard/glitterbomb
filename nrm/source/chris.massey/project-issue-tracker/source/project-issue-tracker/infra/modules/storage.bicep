// storage.bicep — Azure Blob Storage with private attachments container
// No public blob access. Container `attachments` created here.
// App Service MI receives Storage Blob Data Contributor in main.bicep.

@description('Short environment name (dev or prod)')
param environmentName string

@description('Azure region for all resources')
param location string

@description('Storage SKU (Standard_LRS dev / Standard_GRS prod)')
param storageSku string

@description('Blob soft-delete retention in days (7 dev / 30 prod)')
param blobSoftDeleteRetentionDays int

@description('Resource ID of the Log Analytics Workspace for diagnostics')
param logAnalyticsId string

@description('Resource tags applied to all resources')
param tags object

// ─── Storage Account ─────────────────────────────────────────────────────────
// Name: stpit{env} — no hyphens per naming convention

resource storageAccount 'Microsoft.Storage/storageAccounts@2023-05-01' = {
  name: 'stpit${environmentName}'
  location: location
  tags: tags
  kind: 'StorageV2'
  sku: {
    name: storageSku
  }
  properties: {
    accessTier: 'Hot'
    allowBlobPublicAccess: false
    allowSharedKeyAccess: true
    minimumTlsVersion: 'TLS1_2'
    supportsHttpsTrafficOnly: true
    networkAcls: {
      bypass: 'AzureServices'
      defaultAction: 'Allow'
    }
  }
}

// ─── Blob Service (soft-delete settings) ─────────────────────────────────────

resource blobService 'Microsoft.Storage/storageAccounts/blobServices@2023-05-01' = {
  parent: storageAccount
  name: 'default'
  properties: {
    deleteRetentionPolicy: {
      enabled: true
      days: blobSoftDeleteRetentionDays
    }
  }
}

// ─── Attachments Container (private) ─────────────────────────────────────────

resource attachmentsContainer 'Microsoft.Storage/storageAccounts/blobServices/containers@2023-05-01' = {
  parent: blobService
  name: 'attachments'
  properties: {
    publicAccess: 'None'
  }
}

// ─── Diagnostic Settings → LAW ───────────────────────────────────────────────

resource storageDiagnostics 'Microsoft.Insights/diagnosticSettings@2021-05-01-preview' = {
  name: 'stpit${environmentName}-diag'
  scope: blobService
  properties: {
    workspaceId: logAnalyticsId
    logs: [
      {
        category: 'StorageRead'
        enabled: true
      }
      {
        category: 'StorageWrite'
        enabled: true
      }
      {
        category: 'StorageDelete'
        enabled: true
      }
    ]
    metrics: [
      {
        category: 'Transaction'
        enabled: true
      }
    ]
  }
}

// ─── Outputs ────────────────────────────────────────────────────────────────

@description('Resource ID of the Storage Account')
output storageAccountId string = storageAccount.id

@description('Name of the Storage Account')
output storageAccountName string = storageAccount.name
