targetScope = 'resourceGroup'

@description('Azure region for all resources.')
param location string = 'eastus'

@description('Short project name used as a naming prefix.')
param projectName string = 'hatvoting'

@description('Deployment environment.')
@allowed(['dev', 'test', 'prod'])
param environment string = 'dev'

@secure()
@description('SHA-256 hash of the admin password.')
param adminPasswordHash string

@secure()
@description('Random string used to sign express-session cookies (min 32 chars).')
param sessionSecret string

// App Service must be deployed before SWA (SWA needs the App Service resource ID)
module appService 'modules/appservice.bicep' = {
  name: 'deploy-appservice'
  params: {
    location: location
    projectName: projectName
    environment: environment
    adminPasswordHash: adminPasswordHash
    sessionSecret: sessionSecret
  }
}

module swa 'modules/swa.bicep' = {
  name: 'deploy-swa'
  params: {
    location: location
    projectName: projectName
    environment: environment
    appServiceResourceId: appService.outputs.appServiceResourceId
  }
}

output swaUrl string = swa.outputs.swaUrl
output appServiceUrl string = appService.outputs.appServiceUrl
output appServiceName string = appService.outputs.appServiceName
