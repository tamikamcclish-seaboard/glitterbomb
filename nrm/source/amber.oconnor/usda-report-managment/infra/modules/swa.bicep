// =============================================================================
// swa.bicep — Azure Static Web App (Standard SKU) + App Service linked backend
//
// Location is hardcoded to eastus2 — SWA has limited region availability.
// Standard SKU is REQUIRED to support linked App Service backends and custom
// auth configuration. Free SKU does not support linkedBackends.
// =============================================================================

param swaName string
param appServiceResourceId string

@description('Azure region where the linked App Service is deployed. Must match the App Service location so the proxy routes correctly.')
param backendLocation string = 'eastus'

// ---------------------------------------------------------------------------
// Static Web App — Standard SKU
// ---------------------------------------------------------------------------
resource swa 'Microsoft.Web/staticSites@2023-01-01' = {
  name: swaName
  // SWA provisioning region is eastus2 regardless of the main location parameter.
  // Resource availability for SWA is limited and eastus2 is the recommended region.
  location: 'eastus2'
  sku: {
    name: 'Standard'
    tier: 'Standard'
  }
  properties: {
    allowConfigFileUpdates: true
    buildProperties: {
      // We manage CI/CD separately — prevent SWA from generating GitHub Actions workflows.
      skipGithubActionWorkflowGeneration: true
    }
  }
}

// ---------------------------------------------------------------------------
// Linked backend — proxies /api/* to the App Service.
// SWA injects X-MS-CLIENT-PRINCIPAL header into all proxied requests.
// ---------------------------------------------------------------------------
resource swaBackendLink 'Microsoft.Web/staticSites/linkedBackends@2023-01-01' = {
  parent: swa
  name: 'backend'
  properties: {
    backendResourceId: appServiceResourceId
    region: backendLocation
  }
}

output swaDefaultHostname string = swa.properties.defaultHostname
output swaName string = swa.name
