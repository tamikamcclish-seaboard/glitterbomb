// =============================================================================
// main.bicep — USDA Report Management — Infrastructure Orchestrator
//
// Deployment order:
//   1. monitoring      — Log Analytics + App Insights (no dependencies)
//   2. keyvault        — Key Vault with placeholder MI (real role assignment below)
//   3. sql             — SQL Server + Serverless Database
//   4. appservice      — App Service Plan + App Service (needs KV URI + App Insights key)
//   5. swa             — Static Web App + linked backend (needs App Service resource ID)
//   6. kvRoleAssignment — Key Vault Secrets User grant to App Service MI
//
// Circular-dependency resolution:
//   App Service needs the Key Vault URI (to set KV reference app settings).
//   Key Vault needs the App Service MI principal ID (to grant Secrets User role).
//   Resolution: keyvault module is called with a placeholder principal ID
//   ('00000000-0000-0000-0000-000000000000'). The conditional role assignment
//   inside keyvault.bicep is skipped for the placeholder. After App Service
//   deploys and emits its MI ID, a top-level role assignment resource in this
//   file grants the real permission using the App Service module output.
// =============================================================================

targetScope = 'resourceGroup'

@description('Azure region for all resources except SWA (hardcoded to eastus2 in swa.bicep).')
param location string = 'eastus'

@description('Short project prefix used in all resource names.')
param projectPrefix string = 'usda-rpt'

@allowed(['dev', 'test', 'prod'])
param environment string = 'dev'

@description('Object ID of the Entra ID user or service principal that will be set as the SQL Server Entra admin. Get this from: az ad signed-in-user show --query id -o tsv')
param sqlAdminObjectId string

@description('Display name of the Entra ID user or service principal used as SQL admin.')
param sqlAdminLogin string

@allowed(['Development', 'Staging', 'Production'])
param aspNetCoreEnvironment string = 'Development'

// ---------------------------------------------------------------------------
// Resource name variables
// uniqueString provides a 13-char deterministic hash per resource group.
// Key Vault names are limited to 24 chars — use first 6 chars of the suffix.
// ---------------------------------------------------------------------------
var suffix = substring(uniqueString(resourceGroup().id), 0, 6)
var keyVaultName        = 'kv-${projectPrefix}-${environment}-${suffix}'
var sqlServerName       = 'sql-${projectPrefix}-${environment}'
var sqlDatabaseName     = 'sqldb-${projectPrefix}-${environment}'
var appServicePlanName  = 'asp-${projectPrefix}-${environment}'
var appServiceName      = 'app-${projectPrefix}-${environment}'
var swaName             = 'swa-${projectPrefix}-${environment}'
var workspaceName       = 'log-${projectPrefix}-${environment}'
var appInsightsName     = 'appi-${projectPrefix}-${environment}'

// Built-in role: Key Vault Secrets User (read-only — get + list secrets)
var keyVaultSecretsUserRoleId = '4633458b-17de-408a-b874-0445c86b69e7'

// ---------------------------------------------------------------------------
// 1. Monitoring — Log Analytics Workspace + Application Insights
// ---------------------------------------------------------------------------
module monitoring 'modules/monitoring.bicep' = {
  name: 'monitoring-${environment}'
  params: {
    location: location
    workspaceName: workspaceName
    appInsightsName: appInsightsName
  }
}

// ---------------------------------------------------------------------------
// 2. Key Vault — deployed with placeholder MI to break circular dependency.
//    The real Key Vault Secrets User assignment is resource kvRoleAssignment below.
// ---------------------------------------------------------------------------
module keyVault 'modules/keyvault.bicep' = {
  name: 'keyvault-${environment}'
  params: {
    location: location
    keyVaultName: keyVaultName
    // Placeholder: the conditional inside keyvault.bicep skips the role assignment
    // when this sentinel value is passed. The real grant is done below.
    appServicePrincipalId: '00000000-0000-0000-0000-000000000000'
    logAnalyticsWorkspaceId: monitoring.outputs.logAnalyticsWorkspaceId
  }
}

// ---------------------------------------------------------------------------
// 3. SQL Server + Serverless Database
// ---------------------------------------------------------------------------
module sql 'modules/sql.bicep' = {
  name: 'sql-${environment}'
  params: {
    location: location
    sqlServerName: sqlServerName
    sqlDatabaseName: sqlDatabaseName
    sqlAdminObjectId: sqlAdminObjectId
    sqlAdminLogin: sqlAdminLogin
    logAnalyticsWorkspaceId: monitoring.outputs.logAnalyticsWorkspaceId
  }
}

// ---------------------------------------------------------------------------
// 4. App Service Plan + App Service (.NET 8, Linux, System-Assigned MI)
//    Depends on Key Vault (URI for KV reference app settings)
//    and monitoring (App Insights instrumentation key).
// ---------------------------------------------------------------------------
module appService 'modules/appservice.bicep' = {
  name: 'appservice-${environment}'
  params: {
    location: location
    appServicePlanName: appServicePlanName
    appServiceName: appServiceName
    keyVaultUri: keyVault.outputs.keyVaultUri
    appInsightsInstrumentationKey: monitoring.outputs.appInsightsInstrumentationKey
    logAnalyticsWorkspaceId: monitoring.outputs.logAnalyticsWorkspaceId
    aspNetCoreEnvironment: aspNetCoreEnvironment
  }
}

// ---------------------------------------------------------------------------
// 5. Static Web App — Standard SKU with linked App Service backend
// ---------------------------------------------------------------------------
module swa 'modules/swa.bicep' = {
  name: 'swa-${environment}'
  params: {
    swaName: swaName
    appServiceResourceId: appService.outputs.appServiceId
    backendLocation: location
  }
}

// ---------------------------------------------------------------------------
// 6. Key Vault Secrets User role assignment — second pass
//    Resolves circular dependency: uses App Service MI ID from module output.
//    'existing' keyword creates an implicit dependency on the keyVault module
//    (because we use keyVault.outputs.keyVaultName as the resource name).
// ---------------------------------------------------------------------------
resource existingKeyVault 'Microsoft.KeyVault/vaults@2023-02-01' existing = {
  name: keyVault.outputs.keyVaultName
}

resource kvAppServiceRoleAssignment 'Microsoft.Authorization/roleAssignments@2022-04-01' = {
  name: guid(existingKeyVault.id, appService.outputs.appServicePrincipalId, keyVaultSecretsUserRoleId)
  scope: existingKeyVault
  properties: {
    roleDefinitionId: subscriptionResourceId('Microsoft.Authorization/roleDefinitions', keyVaultSecretsUserRoleId)
    principalId: appService.outputs.appServicePrincipalId
    principalType: 'ServicePrincipal'
  }
}

// ---------------------------------------------------------------------------
// Outputs — surfaces values needed for post-deploy steps (secrets, T-SQL)
// ---------------------------------------------------------------------------
output appServiceName string = appServiceName
output appServiceHostname string = appService.outputs.appServiceDefaultHostname
output appServicePrincipalId string = appService.outputs.appServicePrincipalId
output swaHostname string = swa.outputs.swaDefaultHostname
output sqlServerFqdn string = sql.outputs.sqlServerFqdn
output sqlDatabaseName string = sql.outputs.sqlDatabaseName
output sqlConnectionString string = sql.outputs.connectionString
output keyVaultUri string = keyVault.outputs.keyVaultUri
output keyVaultName string = keyVault.outputs.keyVaultName
output logAnalyticsWorkspaceId string = monitoring.outputs.logAnalyticsWorkspaceId
output appInsightsInstrumentationKey string = monitoring.outputs.appInsightsInstrumentationKey
