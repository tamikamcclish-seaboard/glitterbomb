// main.bicep — Damco Document Tracker — Infrastructure Orchestration
// Deploys all modules: Monitoring, App Service, MySQL, Key Vault, SWA, Diagnostics

targetScope = 'resourceGroup'

// --- Parameters ---
@description('Azure region for all resources')
param location string = resourceGroup().location

@description('Environment name (dev, prod)')
@allowed(['dev', 'prod'])
param environment string

@description('Base name for resource naming (e.g., damco-doctracker)')
param baseName string = 'damco-doctracker'

@description('MySQL administrator login')
@secure()
param mysqlAdminLogin string

@description('MySQL administrator password')
@secure()
param mysqlAdminPassword string

@description('Project owner for tagging')
param owner string = 'Damco Document Tracker'

// --- Tags ---
var tags = {
  environment: environment
  project: 'damco-doctracker'
  owner: owner
  managedBy: 'bicep'
}

// --- Module: Monitoring (Log Analytics + App Insights) ---
module monitoring 'modules/monitoring.bicep' = {
  name: 'monitoring-${environment}'
  params: {
    location: location
    baseName: baseName
    tags: tags
  }
}

// --- Module: App Service (Plan + App) ---
module appService 'modules/appService.bicep' = {
  name: 'appService-${environment}'
  params: {
    location: location
    baseName: baseName
    environment: environment
    tags: tags
    appInsightsConnectionString: monitoring.outputs.appInsightsConnectionString
    keyVaultName: 'kv-${baseName}'
  }
}

// --- Module: MySQL Flexible Server ---
module mysql 'modules/mysql.bicep' = {
  name: 'mysql-${environment}'
  params: {
    location: location
    baseName: baseName
    tags: tags
    administratorLogin: mysqlAdminLogin
    administratorPassword: mysqlAdminPassword
    appServiceOutboundIps: appService.outputs.appServiceOutboundIps
  }
}

// --- Module: Key Vault ---
module keyVault 'modules/keyVault.bicep' = {
  name: 'keyVault-${environment}'
  params: {
    location: location
    baseName: baseName
    tags: tags
    tenantId: subscription().tenantId
    appServicePrincipalId: appService.outputs.appServicePrincipalId
    mysqlConnectionString: mysql.outputs.mysqlConnectionString
  }
}

// --- Module: Static Web App ---
module staticWebApp 'modules/staticWebApp.bicep' = {
  name: 'staticWebApp-${environment}'
  params: {
    location: location
    baseName: baseName
    tags: tags
    appServiceResourceId: appService.outputs.appServiceId
  }
}

// --- Module: Diagnostics ---
module diagnostics 'modules/diagnostics.bicep' = {
  name: 'diagnostics-${environment}'
  params: {
    logAnalyticsId: monitoring.outputs.logAnalyticsId
    appServiceName: appService.outputs.appServiceName
    mysqlServerName: mysql.outputs.mysqlServerName
    keyVaultName: keyVault.outputs.keyVaultName
  }
}

// --- Outputs ---
@description('Static Web App default hostname')
output swaHostName string = staticWebApp.outputs.staticWebAppHostName

@description('App Service default hostname')
output apiHostName string = appService.outputs.appServiceHostName

@description('MySQL server FQDN')
output mysqlFqdn string = mysql.outputs.mysqlServerFqdn

@description('Key Vault URI')
output keyVaultUri string = keyVault.outputs.keyVaultUri

@description('Application Insights instrumentation key')
output appInsightsKey string = monitoring.outputs.appInsightsInstrumentationKey
