// modules/keyvault.bicep
// Key Vault + RBAC for App Service managed identity + MySQL connection string secret

@description('Environment name (dev or prod)')
param env string

@description('Azure region for all resources')
param location string

@description('Tags to apply to all resources')
param tags object = {}

@description('Azure AD tenant ID')
param tenantId string

@description('App Service managed identity principal ID for RBAC')
param appServicePrincipalId string

@description('MySQL connection string to store as secret')
@secure()
param mysqlConnectionString string

// ── Key Vault ────────────────────────────────────────────────────────
resource keyVault 'Microsoft.KeyVault/vaults@2023-07-01' = {
  name: 'kv-guymon-visitor-${env}'
  location: location
  tags: tags
  properties: {
    tenantId: tenantId
    sku: {
      family: 'A'
      name: 'standard'
    }
    enableRbacAuthorization: true
    enableSoftDelete: true
    softDeleteRetentionInDays: 7
    enablePurgeProtection: false // dev-friendly; enable in prod via param if needed
  }
}

// ── RBAC — Key Vault Secrets User for App Service ────────────────────
// Built-in role: Key Vault Secrets User (4633458b-17de-408a-b874-0445c86b69e6)
resource secretsUserRoleAssignment 'Microsoft.Authorization/roleAssignments@2022-04-01' = {
  name: guid(keyVault.id, appServicePrincipalId, '4633458b-17de-408a-b874-0445c86b69e6')
  scope: keyVault
  properties: {
    roleDefinitionId: subscriptionResourceId('Microsoft.Authorization/roleDefinitions', '4633458b-17de-408a-b874-0445c86b69e6')
    principalId: appServicePrincipalId
    principalType: 'ServicePrincipal'
  }
}

// ── Secret — MySQL Connection String ─────────────────────────────────
resource mysqlSecret 'Microsoft.KeyVault/vaults/secrets@2023-07-01' = {
  parent: keyVault
  name: 'MySqlConnectionString'
  properties: {
    value: mysqlConnectionString
  }
}

// ── Outputs ──────────────────────────────────────────────────────────
@description('Key Vault URI')
output keyVaultUri string = keyVault.properties.vaultUri

@description('Key Vault resource ID')
output keyVaultId string = keyVault.id

@description('Key Vault name')
output keyVaultName string = keyVault.name
