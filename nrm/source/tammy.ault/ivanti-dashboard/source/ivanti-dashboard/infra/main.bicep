// ──────────────────────────────────────────────────────────────
// Ivanti IT Leadership Dashboard — Main Bicep Orchestrator
// Deploys: SWA, Functions, Storage, Key Vault, App Insights
// ──────────────────────────────────────────────────────────────

targetScope = 'resourceGroup'

@minLength(3)
@description('Name prefix used to compose resource names (e.g., ivanti-dashboard)')
param namePrefix string

@description('Azure region for all resources')
param location string

@description('Environment suffix (e.g., prod, dev)')
param environment string

@description('Tags applied to all resources')
param tags object = {
  project: 'ivanti-dashboard'
  environment: environment
  owner: 'IT-Innovation'
}

// ── Deterministic resource names (must match module logic) ───
var swaName = 'swa-${namePrefix}-${environment}'
var storageAccountName = 'st${replace(namePrefix, '-', '')}${environment}'
var keyVaultName = 'kv-${replace(namePrefix, 'ivanti-dashboard', 'ivanti-dash')}-${environment}'
var storageBlobDataContributorRoleId = 'ba92f5b4-2d11-453d-a403-e96b0029c9fe'

// ── 1. Application Insights + Log Analytics ──────────────────
module appInsights 'modules/appInsights.bicep' = {
  name: 'deploy-appInsights'
  params: {
    namePrefix: namePrefix
    environment: environment
    location: location
    tags: tags
  }
}

// ── 2. Storage Account + Blob Container ──────────────────────
module storageAccount 'modules/storageAccount.bicep' = {
  name: 'deploy-storageAccount'
  params: {
    namePrefix: namePrefix
    environment: environment
    location: location
    tags: tags
    blobContainerName: 'ivanti-dashboard-cache'
  }
}

// ── 3. Key Vault (deployed before Function App) ──────────────
module keyVault 'modules/keyVault.bicep' = {
  name: 'deploy-keyVault'
  params: {
    namePrefix: namePrefix
    environment: environment
    location: location
    tags: tags
  }
}

// ── 4. Function App (Consumption Y1) ────────────────────────
// Depends on: Storage, App Insights, Key Vault (URI)
module functionApp 'modules/functionApp.bicep' = {
  name: 'deploy-functionApp'
  params: {
    namePrefix: namePrefix
    environment: environment
    location: location
    tags: tags
    storageAccountConnectionString: storageAccount.outputs.connectionString
    appInsightsConnectionString: appInsights.outputs.connectionString
    keyVaultUri: keyVault.outputs.vaultUri
  }
}

// ── 5. Key Vault Access Policy for Function App MI ───────────
// Grants the Function App managed identity 'get' permission on secrets
resource existingKeyVault 'Microsoft.KeyVault/vaults@2023-07-01' existing = {
  name: keyVaultName
}

resource keyVaultAccessPolicy 'Microsoft.KeyVault/vaults/accessPolicies@2023-07-01' = {
  parent: existingKeyVault
  name: 'add'
  properties: {
    accessPolicies: [
      {
        tenantId: subscription().tenantId
        objectId: functionApp.outputs.principalId
        permissions: {
          secrets: [
            'get'
          ]
        }
      }
    ]
  }
}

// ── 6. Static Web App ────────────────────────────────────────
module staticWebApp 'modules/staticWebApp.bicep' = {
  name: 'deploy-staticWebApp'
  params: {
    namePrefix: namePrefix
    environment: environment
    location: location
    tags: tags
  }
}

// ── 7. SWA Linked Backend ────────────────────────────────────
// Links SWA to Function App so /api/* routes are proxied
resource existingSwa 'Microsoft.Web/staticSites@2023-12-01' existing = {
  name: swaName
}

resource swaLinkedBackend 'Microsoft.Web/staticSites/linkedBackends@2023-12-01' = {
  parent: existingSwa
  name: 'backend'
  properties: {
    backendResourceId: functionApp.outputs.id
    region: location
  }
  dependsOn: [
    staticWebApp
  ]
}

// ── 8. Role Assignment: Function App → Storage Blob Data Contributor ──
// Allows Function App managed identity to read/write blobs
resource existingStorageAccount 'Microsoft.Storage/storageAccounts@2023-05-01' existing = {
  name: storageAccountName
}

resource storageBlobRoleAssignment 'Microsoft.Authorization/roleAssignments@2022-04-01' = {
  name: guid(resourceGroup().id, storageAccountName, storageBlobDataContributorRoleId)
  scope: existingStorageAccount
  properties: {
    roleDefinitionId: subscriptionResourceId('Microsoft.Authorization/roleDefinitions', storageBlobDataContributorRoleId)
    principalId: functionApp.outputs.principalId
    principalType: 'ServicePrincipal'
  }
}

// ── Outputs ──────────────────────────────────────────────────
output swaDefaultHostname string = staticWebApp.outputs.defaultHostname
output swaUrl string = 'https://${staticWebApp.outputs.defaultHostname}'
output functionAppName string = functionApp.outputs.name
output functionAppHostname string = functionApp.outputs.defaultHostname
output storageAccountName string = storageAccount.outputs.name
output keyVaultUri string = keyVault.outputs.vaultUri
output appInsightsConnectionString string = appInsights.outputs.connectionString
