// Module: keyVault.bicep
// Provisions Key Vault + secrets + access policies for managed identity

@description('Azure region for all resources')
param location string

@description('Base name for resource naming')
param baseName string

@description('Tags to apply to all resources')
param tags object

@description('Tenant ID for access policies')
param tenantId string

@description('App Service managed identity principal ID (for Secret Get access)')
param appServicePrincipalId string

@description('MySQL connection string to store as a secret')
@secure()
param mysqlConnectionString string

// --- Key Vault ---
resource keyVault 'Microsoft.KeyVault/vaults@2023-07-01' = {
  name: 'kv-${baseName}'
  location: location
  tags: tags
  properties: {
    tenantId: tenantId
    sku: {
      family: 'A'
      name: 'standard'
    }
    enableRbacAuthorization: false
    enableSoftDelete: true
    softDeleteRetentionInDays: 90
    accessPolicies: [
      {
        tenantId: tenantId
        objectId: appServicePrincipalId
        permissions: {
          secrets: [
            'get'
          ]
        }
      }
    ]
    networkAcls: {
      defaultAction: 'Allow'
      bypass: 'AzureServices'
    }
  }
}

// --- MySQL Connection String Secret ---
resource mysqlSecret 'Microsoft.KeyVault/vaults/secrets@2023-07-01' = {
  parent: keyVault
  name: 'MySqlConnectionString'
  properties: {
    value: mysqlConnectionString
  }
}

// --- Outputs ---
@description('Key Vault resource ID')
output keyVaultId string = keyVault.id

@description('Key Vault name')
output keyVaultName string = keyVault.name

@description('Key Vault URI')
output keyVaultUri string = keyVault.properties.vaultUri
