// main.bicep — Freight Rate Analysis infrastructure orchestrator
// Provisions all Azure resources for the application: monitoring, Key Vault, SWA, and App Service.
// Deploy via: az deployment sub create --location eastus2 --parameters parameters/dev.bicepparam

targetScope = 'resourceGroup'

@description('Target environment name (dev or prod).')
@allowed(['dev', 'prod'])
param environmentName string

@description('Azure region for all resources except SWA (SWA uses eastus2 regardless).')
param location string

@description('Base application name used in resource naming. Pattern: {type}-{appName}-{env}.')
param appName string = 'freightrateanalysis'

// ── Monitoring (Log Analytics + App Insights) ─────────────────────────────────
// Deployed first — App Service depends on the App Insights connection string output.

module monitoring 'modules/monitoring.bicep' = {
  name: 'deploy-monitoring'
  params: {
    appName: appName
    environmentName: environmentName
    location: location
  }
}

// ── App Service Plan + App Service ────────────────────────────────────────────
// Deployed before Key Vault — Key Vault access policy requires the managed identity principalId.

module appService 'modules/appservice.bicep' = {
  name: 'deploy-appservice'
  params: {
    appName: appName
    environmentName: environmentName
    location: location
    appInsightsConnectionString: monitoring.outputs.appInsightsConnectionString
  }
}

// ── Key Vault ─────────────────────────────────────────────────────────────────
// Access policy grants the App Service managed identity secrets/get + secrets/list (Phase 2).

module keyVault 'modules/keyvault.bicep' = {
  name: 'deploy-keyvault'
  params: {
    appName: appName
    environmentName: environmentName
    location: location
    appServicePrincipalId: appService.outputs.appServicePrincipalId
  }
}

// ── Static Web App ────────────────────────────────────────────────────────────
// Hosts the React frontend. No dependency on other modules at provision time.
// After deploy: link the backend App Service URL and configure SWA role assignments.

module swa 'modules/swa.bicep' = {
  name: 'deploy-swa'
  params: {
    appName: appName
    environmentName: environmentName
  }
}

// ── Outputs ───────────────────────────────────────────────────────────────────

@description('Default hostname of the App Service backend API.')
output appServiceDefaultHostname string = appService.outputs.appServiceDefaultHostname

@description('Default hostname of the Static Web App frontend.')
output swaDefaultHostname string = swa.outputs.swaDefaultHostname

@description('URI of the Key Vault — use for secret reference configuration.')
output keyVaultUri string = keyVault.outputs.keyVaultUri

@description('Application Insights connection string — also wired into App Service app settings.')
output appInsightsConnectionString string = monitoring.outputs.appInsightsConnectionString
