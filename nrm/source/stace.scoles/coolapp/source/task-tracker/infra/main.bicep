// ---------------------------------------------------------------------------
// Task Tracker — Main Orchestrator
// ---------------------------------------------------------------------------

targetScope = 'resourceGroup'

// ---------------------------------------------------------------------------
// Parameters
// ---------------------------------------------------------------------------

@description('Azure region. Defaults to the resource group location.')
param location string = resourceGroup().location

@description('Environment name used in resource naming (dev, test, prod).')
@allowed(['dev', 'test', 'prod'])
param environmentName string = 'dev'

@description('MySQL administrator login name.')
param mysqlAdminLogin string

@secure()
@description('MySQL administrator login password.')
param mysqlAdminPassword string

@description('Entra ID client application ID for App Service EasyAuth.')
param entraClientId string

@description('Resource ID of the shared App Service Plan.')
param planId string

// ---------------------------------------------------------------------------
// Variables
// ---------------------------------------------------------------------------

var tags = {
  project: 'task-tracker'
  environment: environmentName
}

// ---------------------------------------------------------------------------
// Modules
// ---------------------------------------------------------------------------

module swa 'modules/swa.bicep' = {
  name: 'deploy-swa'
  params: {
    name: 'swa-tasktracker-${environmentName}'
    location: location
    tags: tags
  }
}

module mysql 'modules/mysql.bicep' = {
  name: 'deploy-mysql'
  params: {
    name: 'mysql-tasktracker-${environmentName}'
    location: location
    tags: tags
    administratorLogin: mysqlAdminLogin
    administratorLoginPassword: mysqlAdminPassword
  }
}

module appService 'modules/appservice.bicep' = {
  name: 'deploy-appservice'
  params: {
    name: 'app-tasktracker-api-${environmentName}'
    location: location
    tags: tags
    planId: planId
    entraClientId: entraClientId
    mysqlHost: mysql.outputs.fullyQualifiedDomainName
    mysqlDatabase: mysql.outputs.databaseName
    mysqlUser: mysqlAdminLogin
    mysqlPassword: mysqlAdminPassword
  }
}

// ---------------------------------------------------------------------------
// Outputs
// ---------------------------------------------------------------------------

@description('Static Web App default hostname.')
output swaHostname string = swa.outputs.defaultHostname

@description('App Service default hostname.')
output appServiceHostname string = appService.outputs.defaultHostname

@description('App Service managed identity principal ID.')
output appServicePrincipalId string = appService.outputs.principalId

@description('MySQL server FQDN.')
output mysqlFqdn string = mysql.outputs.fullyQualifiedDomainName
