// ---------------------------------------------------------------------------
// Module: keyvault.bicep
// Purpose: Azure Key Vault with RBAC authorization
// ---------------------------------------------------------------------------

@description('Name of the Key Vault.')
param name string

@description('Azure region for the resources.')
param location string

@description('Tags to apply to all resources.')
param tags object

// --- Key Vault ---
resource keyVault 'Microsoft.KeyVault/vaults@2023-07-01' = {
  name: name
  location: location
  tags: tags
  properties: {
    tenantId: subscription().tenantId
    sku: {
      family: 'A'
      name: 'standard'
    }
    enableRbacAuthorization: true
    enableSoftDelete: true
    softDeleteRetentionInDays: 90
    enablePurgeProtection: true
  }
}

// --- Outputs ---
@description('Key Vault URI.')
output uri string = keyVault.properties.vaultUri

@description('Key Vault name.')
output name string = keyVault.name

@description('Key Vault resource ID.')
output id string = keyVault.id
