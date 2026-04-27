// ---------------------------------------------------------------------------
// StarLog Infrastructure — Main Orchestrator
// Composes all modules for a complete environment deployment.
// Resource Group: rg-starlog-{env} (must exist before deployment)
// ---------------------------------------------------------------------------
targetScope = 'resourceGroup'

@description('Deployment environment.')
@allowed([
  'dev'
  'staging'
  'prod'
])
param environment string

@description('Azure region for all resources.')
param location string

@description('Entra ID object ID of the SQL administrator.')
param sqlAdminObjectId string

@description('Login name of the Entra ID SQL administrator.')
param sqlAdminLoginName string

@description('Resource ID of the shared App Service Plan.')
param planId string

// --- Computed names (Azure CAF naming) ---
var tags = {
  project: 'starlog'
  environment: environment
}
var kvName = 'kv-starlog-${environment}'

// ---------------------------------------------------------------------------
// Module deployments
// ---------------------------------------------------------------------------

// --- Application Insights + Log Analytics ---
module appInsights 'modules/appinsights.bicep' = {
  name: 'appinsights-${environment}'
  params: {
    appInsightsName: 'appi-starlog-${environment}'
    logAnalyticsName: 'log-starlog-${environment}'
    location: location
    tags: tags
  }
}

// --- Key Vault (RBAC, role assignments added below after identities are known) ---
module keyVault 'modules/keyvault.bicep' = {
  name: 'keyvault-${environment}'
  params: {
    name: kvName
    location: location
    tags: tags
  }
}

// --- Azure SQL Server + Database ---
module sql 'modules/sql.bicep' = {
  name: 'sql-${environment}'
  params: {
    serverName: 'sql-starlog-${environment}'
    databaseName: 'sqldb-starlog-${environment}'
    location: location
    tags: tags
    adminObjectId: sqlAdminObjectId
    adminLoginName: sqlAdminLoginName
  }
}

// --- App Service Plan + Web App ---
module appService 'modules/appservice.bicep' = {
  name: 'appservice-${environment}'
  params: {
    appName: 'app-starlog-api-${environment}'
    planId: planId
    location: location
    tags: tags
    appInsightsConnectionString: appInsights.outputs.connectionString
    keyVaultName: kvName
  }
}

// --- Azure Functions (Consumption) ---
module functions 'modules/functions.bicep' = {
  name: 'functions-${environment}'
  params: {
    functionAppName: 'func-starlog-${environment}'
    storageAccountName: 'ststarlog${environment}'
    planId: planId
    location: location
    tags: tags
    appInsightsConnectionString: appInsights.outputs.connectionString
    keyVaultName: kvName
  }
}

// --- Static Web App (linked to App Service backend) ---
module swa 'modules/swa.bicep' = {
  name: 'swa-${environment}'
  params: {
    name: 'swa-starlog-${environment}'
    location: location
    tags: tags
    backendResourceId: appService.outputs.id
  }
}

// ---------------------------------------------------------------------------
// Key Vault RBAC — Grant managed identities 'Key Vault Secrets User' role
// ---------------------------------------------------------------------------
var keyVaultSecretsUserRoleId = '4633458b-17de-408a-b874-0445c86b69e6'

resource existingKeyVault 'Microsoft.KeyVault/vaults@2023-07-01' existing = {
  name: kvName
}

resource kvRoleAppService 'Microsoft.Authorization/roleAssignments@2022-04-01' = {
  name: guid(kvName, 'app-starlog-api-${environment}', keyVaultSecretsUserRoleId)
  scope: existingKeyVault
  properties: {
    roleDefinitionId: subscriptionResourceId('Microsoft.Authorization/roleDefinitions', keyVaultSecretsUserRoleId)
    principalId: appService.outputs.principalId
    principalType: 'ServicePrincipal'
  }
  dependsOn: [keyVault]
}

resource kvRoleFunctions 'Microsoft.Authorization/roleAssignments@2022-04-01' = {
  name: guid(kvName, 'func-starlog-${environment}', keyVaultSecretsUserRoleId)
  scope: existingKeyVault
  properties: {
    roleDefinitionId: subscriptionResourceId('Microsoft.Authorization/roleDefinitions', keyVaultSecretsUserRoleId)
    principalId: functions.outputs.principalId
    principalType: 'ServicePrincipal'
  }
  dependsOn: [keyVault]
}

// ---------------------------------------------------------------------------
// Outputs
// ---------------------------------------------------------------------------
@description('Static Web App default URL.')
output swaUrl string = 'https://${swa.outputs.defaultHostname}'

@description('App Service API URL.')
output apiUrl string = 'https://${appService.outputs.defaultHostName}'

@description('Azure Functions app URL.')
output functionsUrl string = 'https://${functions.outputs.defaultHostName}'

@description('SQL Server fully qualified domain name.')
output sqlServerFqdn string = sql.outputs.serverFqdn

@description('SQL Database name.')
output sqlDatabaseName string = sql.outputs.databaseName

@description('Key Vault URI.')
output keyVaultUri string = keyVault.outputs.uri

@description('Application Insights connection string.')
output appInsightsConnectionString string = appInsights.outputs.connectionString

@description('App Service managed identity principal ID.')
output appServicePrincipalId string = appService.outputs.principalId

@description('Functions app managed identity principal ID.')
output functionsPrincipalId string = functions.outputs.principalId
