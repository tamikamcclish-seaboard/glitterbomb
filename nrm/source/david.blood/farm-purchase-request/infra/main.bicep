metadata description = 'Main orchestrator for Farm Purchase Request infrastructure.'

targetScope = 'resourceGroup'

// Parameters
@description('Primary Azure region for all resources.')
param location string = resourceGroup().location

@description('Environment name (dev, test, prod).')
@allowed(['dev', 'test', 'prod'])
param environment string = 'dev'

@description('Project short name used in resource naming.')
param projectName string = 'fpr'

@description('SQL Server administrator login.')
param sqlAdminLogin string

@description('SQL Server administrator password.')
@secure()
param sqlAdminPassword string

@description('Entra ID admin object ID for SQL AAD auth (optional).')
param sqlEntraAdminObjectId string = ''

@description('Entra ID admin display name for SQL AAD auth (optional).')
param sqlEntraAdminName string = ''

@description('Static Web App SKU.')
@allowed(['Free', 'Standard'])
param swaSku string = 'Standard'

@description('App Service Plan SKU.')
param appServiceSkuName string = 'B1'

// Variables
var suffix = '${projectName}-${environment}'
var tags = {
  project: 'farm-purchase-request'
  environment: environment
}

// Module: Azure SQL
module sql 'sql.bicep' = {
  name: 'deploy-sql-${suffix}'
  params: {
    location: location
    serverName: 'sql-${suffix}'
    databaseName: 'sqldb-${suffix}'
    administratorLogin: sqlAdminLogin
    administratorPassword: sqlAdminPassword
    entraAdminObjectId: sqlEntraAdminObjectId
    entraAdminName: sqlEntraAdminName
    tags: tags
  }
}

// Module: App Service
module appService 'appservice.bicep' = {
  name: 'deploy-app-${suffix}'
  params: {
    location: location
    appName: 'app-${suffix}'
    planName: 'plan-${suffix}'
    skuName: appServiceSkuName
    sqlConnectionString: '${sql.outputs.connectionStringTemplate}Authentication=Active Directory Default;'
    tags: tags
  }
}

// Module: Static Web App
module swa 'swa.bicep' = {
  name: 'deploy-swa-${suffix}'
  params: {
    location: location
    name: 'swa-${suffix}'
    sku: swaSku
    linkedBackendResourceId: appService.outputs.id
    tags: tags
  }
}

// Outputs
@description('Static Web App default hostname.')
output swaHostname string = swa.outputs.defaultHostname

@description('App Service default hostname.')
output appServiceHostname string = appService.outputs.defaultHostname

@description('SQL Server FQDN.')
output sqlServerFqdn string = sql.outputs.serverFqdn

@description('App Service managed identity principal ID.')
output appServicePrincipalId string = appService.outputs.principalId
