metadata description = 'Azure Static Web App module for Farm Purchase Request frontend.'

// Parameters
@description('Location for the Static Web App resource.')
param location string

@description('Base name for the Static Web App.')
param name string

@description('SKU for the Static Web App.')
@allowed(['Free', 'Standard'])
param sku string = 'Standard'

@description('App Service resource ID for the linked backend.')
param linkedBackendResourceId string = ''

@description('Tags to apply to the resource.')
param tags object = {}

// Resource
resource staticWebApp 'Microsoft.Web/staticSites@2023-12-01' = {
  name: name
  location: location
  tags: tags
  sku: {
    name: sku
    tier: sku
  }
  properties: {
    stagingEnvironmentPolicy: 'Enabled'
    allowConfigFileUpdates: true
    enterpriseGradeCdnStatus: 'Disabled'
  }
}

// Link the backend App Service if provided
resource linkedBackend 'Microsoft.Web/staticSites/linkedBackends@2023-12-01' = if (!empty(linkedBackendResourceId)) {
  name: 'backend'
  parent: staticWebApp
  properties: {
    backendResourceId: linkedBackendResourceId
    region: location
  }
}

// Outputs
@description('Static Web App resource ID.')
output id string = staticWebApp.id

@description('Static Web App default hostname.')
output defaultHostname string = staticWebApp.properties.defaultHostname

@description('Static Web App name.')
output name string = staticWebApp.name
