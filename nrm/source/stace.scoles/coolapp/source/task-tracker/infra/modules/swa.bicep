// ---------------------------------------------------------------------------
// Static Web App — Free tier
// ---------------------------------------------------------------------------

@description('Name of the Static Web App resource.')
param name string

@description('Azure region for the resource.')
param location string

@description('Resource tags.')
param tags object

resource staticWebApp 'Microsoft.Web/staticSites@2023-12-01' = {
  name: name
  location: location
  tags: tags
  sku: {
    name: 'Free'
    tier: 'Free'
  }
  properties: {}
}

@description('Default hostname of the Static Web App.')
output defaultHostname string = staticWebApp.properties.defaultHostname

@description('Resource ID of the Static Web App.')
output id string = staticWebApp.id
