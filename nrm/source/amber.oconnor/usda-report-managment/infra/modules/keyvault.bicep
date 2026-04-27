// =============================================================================
// keyvault.bicep — Azure Key Vault (Standard SKU, RBAC authorization)
//
// Circular-dependency note: appServicePrincipalId is passed from main.bicep.
// On the first module call, '00000000-0000-0000-0000-000000000000' is used as
// a placeholder; the conditional below skips the assignment in that case.
// main.bicep creates the real role assignment after the App Service MI is known.
// =============================================================================

param location string
param keyVaultName string

@description('System-assigned MI object ID for the App Service. Pass placeholder 00000000-0000-0000-0000-000000000000 on first deploy; real assignment is created in main.bicep.')
param appServicePrincipalId string

param logAnalyticsWorkspaceId string

var keyVaultSecretsUserRoleId = '4633458b-17de-408a-b874-0445c86b69e7' // Key Vault Secrets User (read-only)

resource keyVault 'Microsoft.KeyVault/vaults@2023-02-01' = {
  name: keyVaultName
  location: location
  properties: {
    sku: {
      family: 'A'
      name: 'standard'
    }
    tenantId: tenant().tenantId
    enableRbacAuthorization: true
    enableSoftDelete: true
    softDeleteRetentionInDays: 90
    enablePurgeProtection: true
    publicNetworkAccess: 'Enabled'
    networkAcls: {
      defaultAction: 'Allow'
      bypass: 'AzureServices'
      ipRules: []
      virtualNetworkRules: []
    }
  }
}

// Conditional: skipped when placeholder principal ID is passed.
// The real assignment is created in main.bicep after App Service MI object ID is available.
resource kvSecretsUserAssignment 'Microsoft.Authorization/roleAssignments@2022-04-01' = if (appServicePrincipalId != '00000000-0000-0000-0000-000000000000') {
  name: guid(keyVault.id, appServicePrincipalId, keyVaultSecretsUserRoleId)
  scope: keyVault
  properties: {
    roleDefinitionId: subscriptionResourceId('Microsoft.Authorization/roleDefinitions', keyVaultSecretsUserRoleId)
    principalId: appServicePrincipalId
    principalType: 'ServicePrincipal'
  }
}

resource kvDiagnosticSettings 'Microsoft.Insights/diagnosticSettings@2021-05-01-preview' = {
  name: 'kv-diag-settings'
  scope: keyVault
  properties: {
    workspaceId: logAnalyticsWorkspaceId
    logs: [
      {
        category: 'AuditEvent'
        enabled: true
      }
    ]
    metrics: [
      {
        category: 'AllMetrics'
        enabled: true
      }
    ]
  }
}

output keyVaultUri string = keyVault.properties.vaultUri
output keyVaultName string = keyVault.name
