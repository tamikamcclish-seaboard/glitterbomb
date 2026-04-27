// ---------------------------------------------------------------------------
// Module: swa.bicep
// Purpose: Azure Static Web App (Standard plan) with linked App Service backend
// ---------------------------------------------------------------------------

@description('Name of the Static Web App.')
param name string

@description('Azure region for the resources.')
param location string

@description('Tags to apply to all resources.')
param tags object

@description('Resource ID of the linked App Service backend.')
param backendResourceId string

// --- Static Web App (Standard SKU for linked backend + custom auth config) ---
resource swa 'Microsoft.Web/staticSites@2023-12-01' = {
  name: name
  location: location
  tags: tags
  sku: {
    name: 'Standard'
    tier: 'Standard'
  }
  properties: {
    stagingEnvironmentPolicy: 'Enabled'
    allowConfigFileUpdates: true
    buildProperties: {
      appLocation: '/'
      outputLocation: 'dist'
    }
  }
}

// --- Linked Backend (App Service API) ---
resource linkedBackend 'Microsoft.Web/staticSites/linkedBackends@2022-09-01' = {
  parent: swa
  name: 'backend'
  properties: {
    backendResourceId: backendResourceId
    region: location
  }
}

// --- Outputs ---
@description('Static Web App default hostname.')
output defaultHostname string = swa.properties.defaultHostname

@description('Static Web App resource ID.')
output id string = swa.id

@description('Static Web App name.')
output name string = swa.name
