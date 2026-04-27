// ────────────────────────────────────────────────────────────────────────────
// Module: Shared Static Web App
// Single SWA instance per environment hosting all frontend apps under sub-paths.
//
// URL patterns:
//   dev:  stapp-innovation-dev.azurestaticapps.net/{username}/{project}
//   test: stapp-innovation-test.azurestaticapps.net/{project}
//   prod: stapp-innovation-prod.azurestaticapps.net/{project}
//
// Each app is deployed into its sub-folder. The staticwebapp.config.json at
// the SWA root handles per-path navigation fallback rewrites.
// ────────────────────────────────────────────────────────────────────────────

@description('Project area name (e.g. innovation).')
param projectArea string

@description('Environment suffix (dev, test, prod).')
param environmentName string

@description('Azure region for the SWA. SWA supports limited regions — default eastus2.')
param location string

@description('SWA SKU: Free or Standard. Standard required for custom domains and linked backends.')
param skuName string = 'Standard'

@description('Custom domain to configure. Leave empty to skip.')
param customDomain string = ''

@description('Resource tags.')
param tags object = {}

// ── Naming (Azure CAF: stapp-<workload>-<env>) ────────────────────────────
var swaName = 'stapp-${projectArea}-${environmentName}'

// ── Static Web App ─────────────────────────────────────────────────────────
resource swa 'Microsoft.Web/staticSites@2023-12-01' = {
  name: swaName
  location: location
  tags: tags
  sku: {
    name: skuName
    tier: skuName
  }
  properties: {
    stagingEnvironmentPolicy: 'Enabled'
    buildProperties: {
      skipGithubActionWorkflowGeneration: true
    }
  }
}

// ── Custom Domain ──────────────────────────────────────────────────────────
// Requires a CNAME record pointing customDomain → swa.properties.defaultHostname
// Azure auto-provisions a managed SSL certificate.
resource swaCustomDomain 'Microsoft.Web/staticSites/customDomains@2023-12-01' = if (!empty(customDomain)) {
  parent: swa
  name: customDomain
  properties: {}
}

// ── Outputs ────────────────────────────────────────────────────────────────
output swaName string = swa.name
output swaResourceId string = swa.id
output swaDefaultHostname string = swa.properties.defaultHostname
output swaUrl string = 'https://${swa.properties.defaultHostname}'
