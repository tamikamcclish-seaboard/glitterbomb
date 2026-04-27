// modules/swa.bicep
// Azure Static Web App with linked backend

@description('Environment name (dev or prod)')
param env string

@description('Azure region for all resources')
param location string

@description('Tags to apply to all resources')
param tags object = {}

@description('SWA SKU: Free for dev, Standard for prod')
@allowed(['Free', 'Standard'])
param skuName string

@description('Resource ID of the linked App Service backend')
param backendResourceId string

// ── Static Web App ───────────────────────────────────────────────────
resource swa 'Microsoft.Web/staticSites@2023-12-01' = {
  name: 'swa-guymon-visitor-${env}'
  location: location
  tags: tags
  sku: {
    name: skuName
    tier: skuName
  }
  properties: {
    stagingEnvironmentPolicy: 'Enabled'
    allowConfigFileUpdates: true
    buildProperties: {
      skipGithubActionWorkflowGeneration: true
    }
  }
}

// ── Linked Backend ───────────────────────────────────────────────────
resource linkedBackend 'Microsoft.Web/staticSites/linkedBackends@2023-12-01' = {
  parent: swa
  name: 'backend'
  properties: {
    backendResourceId: backendResourceId
    region: location
  }
}

// ── Outputs ──────────────────────────────────────────────────────────
@description('Static Web App default hostname')
output swaDefaultHostname string = swa.properties.defaultHostname

@description('Static Web App resource ID')
output swaId string = swa.id
