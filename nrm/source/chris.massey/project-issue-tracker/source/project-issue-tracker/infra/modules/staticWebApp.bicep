// staticWebApp.bicep — Azure Static Web App (Standard S1) with App Service backend link
// IP restriction for corp CIDR is configured in Azure Portal (Standard S1 feature), not ARM.

@description('Short environment name (dev or prod)')
param environmentName string

@description('Azure region for all resources')
param location string

@description('Resource ID of the Log Analytics Workspace for diagnostics')
param logAnalyticsId string

@description('Resource ID of the App Service to link as backend')
param appServiceId string

@description('Application (client) ID of the Entra app registration for SWA authentication')
@secure()
param azureClientId string

@description('Client secret of the Entra app registration for SWA authentication')
@secure()
param azureClientSecret string

@description('Resource tags applied to all resources')
param tags object

// ─── Static Web App ──────────────────────────────────────────────────────────

resource staticWebApp 'Microsoft.Web/staticSites@2023-01-01' = {
  name: 'swa-pit-${environmentName}'
  location: location
  tags: tags
  sku: {
    name: 'Standard'
    tier: 'Standard'
  }
  properties: {}
}

// ─── Linked Backend (App Service) ────────────────────────────────────────────

resource swaLinkedBackend 'Microsoft.Web/staticSites/linkedBackends@2023-01-01' = {
  parent: staticWebApp
  name: 'backend'
  properties: {
    backendResourceId: appServiceId
    region: location
  }
}

// ─── App Settings ─────────────────────────────────────────────────────────────

resource swaAppSettings 'Microsoft.Web/staticSites/config@2023-01-01' = {
  parent: staticWebApp
  name: 'appsettings'
  properties: {
    AZURE_CLIENT_ID: azureClientId
    AZURE_CLIENT_SECRET: azureClientSecret
  }
}

// ─── Diagnostic Settings → LAW ───────────────────────────────────────────────

resource swaDiagnostics 'Microsoft.Insights/diagnosticSettings@2021-05-01-preview' = {
  name: 'swa-pit-${environmentName}-diag'
  scope: staticWebApp
  properties: {
    workspaceId: logAnalyticsId
    logs: [
      {
        categoryGroup: 'allLogs'
        enabled: true
      }
    ]
    metrics: [
      {
        category: 'AllMetrics'
        enabled: true
      }
    ]
  }
}

// ─── Outputs ────────────────────────────────────────────────────────────────

@description('Resource ID of the Static Web App')
output swaId string = staticWebApp.id

@description('Name of the Static Web App')
output swaName string = staticWebApp.name

@description('Default hostname of the Static Web App')
output swaDefaultHostname string = staticWebApp.properties.defaultHostname
