// swa.bicep — Azure Static Web App
// Hosts the React + Vite frontend. Provides SWA built-in auth (Entra ID) and proxies
// /api/* requests to the App Service backend (configured post-deploy via SWA linked backend).
//
// SKU selection:
//   Free  — dev/PoC. Does not support private endpoints, VNet integration, or IP restriction.
//   Standard — prod. Enables IP restriction to corporate network (NF10). REQUIRED before go-live.
//   Pre-production action item P1: upgrade to Standard before production go-live.
//
// NOTE: SWA has limited region availability. This module hard-codes 'eastus2' for the SWA location
// regardless of the main.bicep location param. Do not move SWA to a location that lacks support.

@description('Base application name used in resource naming.')
param appName string

@description('Target environment name. dev = Free SKU; prod = Standard SKU.')
@allowed(['dev', 'prod'])
param environmentName string

// SWA region is pinned to eastus2 — limited region availability for this resource type.
var swaLocation = 'eastus2'

// For production, Standard SKU is required to enable enterprise auth config and IP restrictions (NF10).
var skuName = environmentName == 'prod' ? 'Standard' : 'Free'
var skuTier = environmentName == 'prod' ? 'Standard' : 'Free'

// ── Static Web App ────────────────────────────────────────────────────────────

resource swa 'Microsoft.Web/staticSites@2023-12-01' = {
  name: 'swa-${appName}-${environmentName}'
  location: swaLocation
  tags: {
    environment: environmentName
    project: appName
    owner: 'platform-engineer'
  }
  sku: {
    name: skuName
    tier: skuTier
  }
  properties: {
    // buildProperties and repositoryUrl are not set here — deployment is handled by Azure DevOps pipeline.
    // staticwebapp.config.json in the repo root controls routing, auth, and fallback rules.
  }
}

// ── Outputs ───────────────────────────────────────────────────────────────────

@description('Default hostname of the Static Web App — use as the allowed CORS origin in appservice.bicep after deploy.')
output swaDefaultHostname string = swa.properties.defaultHostname

@description('Resource ID of the Static Web App — used for linked backend configuration post-deploy.')
output swaId string = swa.id
