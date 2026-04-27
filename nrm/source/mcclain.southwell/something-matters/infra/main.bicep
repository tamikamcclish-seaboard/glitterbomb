// main.bicep
// Orchestrator — composes all modules for Guymon Visitor Sign-In Kiosk

targetScope = 'resourceGroup'

// ── Parameters ───────────────────────────────────────────────────────

@description('Environment name')
@allowed(['dev', 'prod'])
param env string

@description('Azure region for all resources')
param location string = 'southcentralus'

@description('MySQL administrator login name')
@secure()
param mysqlAdminLogin string

@description('MySQL administrator login password')
@secure()
param mysqlAdminPassword string

// ── Variables ────────────────────────────────────────────────────────

var tags = {
  project: 'guymon-visitor-kiosk'
  environment: env
  managedBy: 'bicep'
}

var swaSkuName = env == 'prod' ? 'Standard' : 'Free'

// ── Module: Application Insights + Log Analytics ─────────────────────

module insights 'modules/insights.bicep' = {
  name: 'insights-${env}'
  params: {
    env: env
    location: location
    tags: tags
  }
}

// ── Module: App Service Plan + App Service ───────────────────────────
// Depends on: insights (for connection string), keyvault (for URI)
// Note: Key Vault deploys after App Service (needs principal ID),
//       so we use a placeholder and update app settings post-deploy,
//       or we break the circular dependency by deploying in two passes.
//       Here we use the deterministic Key Vault URI pattern.

var keyVaultUri = 'https://kv-guymon-visitor-${env}.vault.azure.net/'

module appService 'modules/appservice.bicep' = {
  name: 'appservice-${env}'
  params: {
    env: env
    location: location
    tags: tags
    appInsightsConnectionString: insights.outputs.appInsightsConnectionString
    logAnalyticsWorkspaceId: insights.outputs.logAnalyticsWorkspaceId
    keyVaultUri: keyVaultUri
  }
}

// ── Module: MySQL Flexible Server ────────────────────────────────────

module mysql 'modules/mysql.bicep' = {
  name: 'mysql-${env}'
  params: {
    env: env
    location: location
    tags: tags
    administratorLogin: mysqlAdminLogin
    administratorLoginPassword: mysqlAdminPassword
    logAnalyticsWorkspaceId: insights.outputs.logAnalyticsWorkspaceId
  }
}

// ── Module: Key Vault ────────────────────────────────────────────────
// Depends on: appService (for managed identity principal ID), mysql (for connection string)

module keyVault 'modules/keyvault.bicep' = {
  name: 'keyvault-${env}'
  params: {
    env: env
    location: location
    tags: tags
    tenantId: tenant().tenantId
    appServicePrincipalId: appService.outputs.appServicePrincipalId
    mysqlConnectionString: '${mysql.outputs.mysqlConnectionString}Pwd=${mysqlAdminPassword};'
  }
}

// ── Module: Static Web App ───────────────────────────────────────────
// Depends on: appService (for linked backend resource ID)

module swa 'modules/swa.bicep' = {
  name: 'swa-${env}'
  params: {
    env: env
    location: location
    tags: tags
    skuName: swaSkuName
    backendResourceId: appService.outputs.appServiceId
  }
}

// ── Outputs ──────────────────────────────────────────────────────────

@description('Static Web App default hostname')
output swaHostname string = swa.outputs.swaDefaultHostname

@description('App Service default hostname')
output appServiceHostname string = appService.outputs.appServiceDefaultHostname

@description('MySQL server FQDN')
output mysqlFqdn string = mysql.outputs.mysqlFqdn

@description('Key Vault URI')
output keyVaultUri string = keyVault.outputs.keyVaultUri

@description('Application Insights connection string')
output appInsightsConnectionString string = insights.outputs.appInsightsConnectionString
