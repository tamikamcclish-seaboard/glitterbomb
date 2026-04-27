// ──────────────────────────────────────────────────────────────
// Module: Key Vault (Standard tier)
// Stores Ivanti API credentials; Function App MI has Get permission
// ──────────────────────────────────────────────────────────────

param namePrefix string
param environment string
param location string
param tags object = {}
param tenantId string = subscription().tenantId

// Key Vault names: 3-24 chars, alphanumeric and hyphens
var keyVaultName = 'kv-${replace(namePrefix, 'ivanti-dashboard', 'ivanti-dash')}-${environment}'

resource keyVault 'Microsoft.KeyVault/vaults@2023-07-01' = {
  name: keyVaultName
  location: location
  tags: tags
  properties: {
    sku: {
      family: 'A'
      name: 'standard'
    }
    tenantId: tenantId
    enabledForDeployment: false
    enabledForTemplateDeployment: false
    enabledForDiskEncryption: false
    enableSoftDelete: true
    softDeleteRetentionInDays: 7
    accessPolicies: []
  }
}

// Placeholder secrets — values populated manually post-deploy
resource secretIvantiApiKey 'Microsoft.KeyVault/vaults/secrets@2023-07-01' = {
  parent: keyVault
  name: 'ivanti-api-key'
  properties: {
    value: 'REPLACE-AFTER-DEPLOY'
  }
}

resource secretIvantiBaseUrl 'Microsoft.KeyVault/vaults/secrets@2023-07-01' = {
  parent: keyVault
  name: 'ivanti-base-url'
  properties: {
    value: 'REPLACE-AFTER-DEPLOY'
  }
}

resource secretIvantiApiSecret 'Microsoft.KeyVault/vaults/secrets@2023-07-01' = {
  parent: keyVault
  name: 'ivanti-api-secret'
  properties: {
    value: 'REPLACE-AFTER-DEPLOY'
  }
}

output vaultUri string = keyVault.properties.vaultUri
output id string = keyVault.id
output name string = keyVault.name
