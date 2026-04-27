// main.bicep — Top-level orchestration for Project Issue Tracker
// Deploy order: monitoring → keyVault → storage → openai → sql → appService → staticWebApp
// RBAC role assignments follow all modules; no hardcoded SKUs — values come from .bicepparam files.

targetScope = 'resourceGroup'

// ─── Parameters ──────────────────────────────────────────────────────────────

@description('Short environment name (dev or prod)')
param environmentName string

@description('Azure region for all resources')
param location string

@description('Resource tags applied to all resources')
param tags object

@description('Login name for the Entra SQL administrator')
param sqlAdminLogin string

@description('Object ID of the Entra user or group that will be the SQL Entra admin')
@secure()
param sqlAdminObjectId string

@description('Application (client) ID of the SWA Entra app registration')
@secure()
param azureClientId string

@description('Client secret of the SWA Entra app registration')
@secure()
param azureClientSecret string

@description('Allowed CORS origin (SWA default hostname). Leave empty on initial provision; set after first deploy.')
param corsOrigin string = ''

@description('App Service Plan SKU name (B2 dev / P1v3 prod)')
param appServicePlanSku string

@description('SQL Database SKU name (Standard S3 dev / GP_Gen5_2 prod)')
param sqlDatabaseSku string

@description('Enable zone redundancy on the SQL Database (false dev / true prod)')
param zoneRedundant bool

@description('Short-term backup retention in days (7 dev / 35 prod)')
param shortTermBackupRetentionDays int

@description('Storage Account SKU (Standard_LRS dev / Standard_GRS prod)')
param storageSku string

@description('Blob soft-delete retention in days (7 dev / 30 prod)')
param blobSoftDeleteRetentionDays int

@description('Key Vault soft-delete retention in days (7 dev / 90 prod)')
param softDeleteRetentionInDays int

@description('Enable Key Vault purge protection (false dev / true prod)')
param enablePurgeProtection bool

@description('GPT-4o capacity in thousands of tokens per minute (10 dev / 40 prod)')
param gpt4oCapacity int

@description('Log Analytics retention in days (30 dev / 90 prod)')
param retentionInDays int

@description('ASP.NET Core environment name (Development / Production)')
param aspnetcoreEnvironment string

// ─── Computed Values ─────────────────────────────────────────────────────────

var sqlConnectionString = 'Server=tcp:sql-pit-${environmentName}.database.windows.net,1433;Database=sqldb-pit-${environmentName};Authentication=Active Directory Default;Encrypt=True'

// ─── Monitoring Module ───────────────────────────────────────────────────────

module monitoringModule './modules/monitoring.bicep' = {
  name: 'monitoring'
  params: {
    environmentName: environmentName
    location: location
    retentionInDays: retentionInDays
    tags: tags
  }
}

// ─── Key Vault Module ────────────────────────────────────────────────────────

module keyVaultModule './modules/keyVault.bicep' = {
  name: 'keyVault'
  params: {
    environmentName: environmentName
    location: location
    softDeleteRetentionInDays: softDeleteRetentionInDays
    enablePurgeProtection: enablePurgeProtection
    logAnalyticsId: monitoringModule.outputs.logAnalyticsId
    tags: tags
  }
}

// ─── Storage Module ──────────────────────────────────────────────────────────

module storageModule './modules/storage.bicep' = {
  name: 'storage'
  params: {
    environmentName: environmentName
    location: location
    storageSku: storageSku
    blobSoftDeleteRetentionDays: blobSoftDeleteRetentionDays
    logAnalyticsId: monitoringModule.outputs.logAnalyticsId
    tags: tags
  }
}

// ─── OpenAI Module ───────────────────────────────────────────────────────────

module openAiModule './modules/openai.bicep' = {
  name: 'openai'
  params: {
    environmentName: environmentName
    location: location
    gpt4oCapacity: gpt4oCapacity
    logAnalyticsId: monitoringModule.outputs.logAnalyticsId
    tags: tags
  }
}

// ─── SQL Module ───────────────────────────────────────────────────────────────

module sqlModule './modules/sql.bicep' = {
  name: 'sql'
  params: {
    environmentName: environmentName
    location: location
    sqlAdminLogin: sqlAdminLogin
    sqlAdminObjectId: sqlAdminObjectId
    sqlDatabaseSku: sqlDatabaseSku
    zoneRedundant: zoneRedundant
    shortTermBackupRetentionDays: shortTermBackupRetentionDays
    logAnalyticsId: monitoringModule.outputs.logAnalyticsId
    tags: tags
  }
}

// ─── App Service Module ──────────────────────────────────────────────────────

module appServiceModule './modules/appService.bicep' = {
  name: 'appService'
  params: {
    environmentName: environmentName
    location: location
    appServicePlanSku: appServicePlanSku
    sqlConnectionString: sqlConnectionString
    openAiEndpoint: openAiModule.outputs.openAiEndpoint
    openAiDeploymentName: 'gpt-4o'
    keyVaultName: keyVaultModule.outputs.keyVaultName
    keyVaultUri: keyVaultModule.outputs.keyVaultUri
    blobAccountName: storageModule.outputs.storageAccountName
    aspnetcoreEnvironment: aspnetcoreEnvironment
    corsOrigin: corsOrigin
    logAnalyticsId: monitoringModule.outputs.logAnalyticsId
    tags: tags
  }
}

// ─── Static Web App Module ────────────────────────────────────────────────────

module staticWebAppModule './modules/staticWebApp.bicep' = {
  name: 'staticWebApp'
  params: {
    environmentName: environmentName
    location: location
    logAnalyticsId: monitoringModule.outputs.logAnalyticsId
    appServiceId: appServiceModule.outputs.appServiceId
    azureClientId: azureClientId
    azureClientSecret: azureClientSecret
    tags: tags
  }
}

// ─── Existing Resource References (for RBAC scoping) ─────────────────────────
// Names are derived from environmentName directly (a deployment-start param) so that
// these references — and the role assignment names — satisfy BCP120.

resource storageAccountRef 'Microsoft.Storage/storageAccounts@2023-05-01' existing = {
  name: 'stpit${environmentName}'
}

resource keyVaultRef 'Microsoft.KeyVault/vaults@2023-07-01' existing = {
  name: 'kv-pit-${environmentName}'
}

resource openAiRef 'Microsoft.CognitiveServices/accounts@2024-04-01-preview' existing = {
  name: 'oai-pit-${environmentName}'
}

// ─── RBAC Role Assignments ────────────────────────────────────────────────────
// App Service managed identity receives least-privilege roles on each dependent resource.
// guid() uses resource-name strings (deploy-start values) for BCP120 compliance;
// principalId is a runtime module output — valid in properties, not in name/scope.

var storageBlobContributorRoleId = 'ba92f5b4-2d11-453d-a403-e96b0029c9fe'
var keyVaultSecretsUserRoleId    = '4633458b-17de-408a-b874-0445c86b69e0'
var openAiUserRoleId             = '5e0bd9bd-7b93-4f28-af87-19fc36ad61bd'

resource storageBlobContributorAssignment 'Microsoft.Authorization/roleAssignments@2022-04-01' = {
  name: guid('app-pit-${environmentName}', storageBlobContributorRoleId, 'stpit${environmentName}')
  scope: storageAccountRef
  properties: {
    roleDefinitionId: resourceId('Microsoft.Authorization/roleDefinitions', storageBlobContributorRoleId)
    principalId: appServiceModule.outputs.appServicePrincipalId
    principalType: 'ServicePrincipal'
  }
}

resource keyVaultSecretsUserAssignment 'Microsoft.Authorization/roleAssignments@2022-04-01' = {
  name: guid('app-pit-${environmentName}', keyVaultSecretsUserRoleId, 'kv-pit-${environmentName}')
  scope: keyVaultRef
  properties: {
    roleDefinitionId: resourceId('Microsoft.Authorization/roleDefinitions', keyVaultSecretsUserRoleId)
    principalId: appServiceModule.outputs.appServicePrincipalId
    principalType: 'ServicePrincipal'
  }
}

resource openAiUserAssignment 'Microsoft.Authorization/roleAssignments@2022-04-01' = {
  name: guid('app-pit-${environmentName}', openAiUserRoleId, 'oai-pit-${environmentName}')
  scope: openAiRef
  properties: {
    roleDefinitionId: resourceId('Microsoft.Authorization/roleDefinitions', openAiUserRoleId)
    principalId: appServiceModule.outputs.appServicePrincipalId
    principalType: 'ServicePrincipal'
  }
}

// ─── Outputs ────────────────────────────────────────────────────────────────

@description('Default hostname of the Static Web App')
output swaDefaultHostname string = staticWebAppModule.outputs.swaDefaultHostname

@description('Default hostname of the App Service')
output appServiceDefaultHostname string = appServiceModule.outputs.appServiceDefaultHostname

@description('Fully qualified domain name of the SQL Server')
output sqlServerFqdn string = sqlModule.outputs.sqlServerFqdn

@description('Application Insights connection string')
output appInsightsConnectionString string = monitoringModule.outputs.appInsightsConnectionString

@description('URI of the Key Vault')
output keyVaultUri string = keyVaultModule.outputs.keyVaultUri
