// Module: staticWebApp.bicep
// Provisions Azure Static Web App (Standard SKU) with linked App Service backend

@description('Azure region for SWA (typically a global region)')
param location string

@description('Base name for resource naming')
param baseName string

@description('Tags to apply to all resources')
param tags object

@description('App Service resource ID to link as backend')
param appServiceResourceId string

// --- Static Web App ---
resource staticWebApp 'Microsoft.Web/staticSites@2023-12-01' = {
  name: 'swa-${baseName}'
  location: location
  tags: tags
  sku: {
    name: 'Standard'
    tier: 'Standard'
  }
  properties: {
    stagingEnvironmentPolicy: 'Enabled'
    allowConfigFileUpdates: true
    enterpriseGradeCdnStatus: 'Disabled'
  }
}

// --- Linked Backend (App Service) ---
resource linkedBackend 'Microsoft.Web/staticSites/linkedBackends@2023-12-01' = {
  parent: staticWebApp
  name: 'backend'
  properties: {
    backendResourceId: appServiceResourceId
    region: location
  }
}

// --- Outputs ---
@description('Static Web App resource ID')
output staticWebAppId string = staticWebApp.id

@description('Static Web App name')
output staticWebAppName string = staticWebApp.name

@description('Static Web App default hostname')
output staticWebAppHostName string = staticWebApp.properties.defaultHostname
