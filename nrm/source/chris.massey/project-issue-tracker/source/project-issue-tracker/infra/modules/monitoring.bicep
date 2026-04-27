// monitoring.bicep — Log Analytics Workspace + Application Insights
// Deployed first; all other modules reference the LAW resource ID.

@description('Short environment name (dev or prod)')
param environmentName string

@description('Azure region for all resources')
param location string

@description('Log Analytics retention in days (30 dev / 90 prod)')
param retentionInDays int

@description('Resource tags applied to all resources')
param tags object

// ─── Log Analytics Workspace ────────────────────────────────────────────────

resource logAnalytics 'Microsoft.OperationalInsights/workspaces@2023-09-01' = {
  name: 'law-pit-${environmentName}'
  location: location
  tags: tags
  properties: {
    sku: {
      name: 'PerGB2018'
    }
    retentionInDays: retentionInDays
    publicNetworkAccessForIngestion: 'Enabled'
    publicNetworkAccessForQuery: 'Enabled'
  }
}

// ─── Application Insights (workspace-based) ─────────────────────────────────

resource appInsights 'Microsoft.Insights/components@2020-02-02' = {
  name: 'appi-pit-${environmentName}'
  location: location
  tags: tags
  kind: 'web'
  properties: {
    Application_Type: 'web'
    WorkspaceResourceId: logAnalytics.id
    IngestionMode: 'LogAnalytics'
    publicNetworkAccessForIngestion: 'Enabled'
    publicNetworkAccessForQuery: 'Enabled'
  }
}

// ─── Outputs ────────────────────────────────────────────────────────────────

@description('Resource ID of the Log Analytics Workspace')
output logAnalyticsId string = logAnalytics.id

@description('Connection string for Application Insights')
output appInsightsConnectionString string = appInsights.properties.ConnectionString

@description('Instrumentation key for Application Insights (legacy)')
output appInsightsInstrumentationKey string = appInsights.properties.InstrumentationKey

@description('Resource ID of Application Insights')
output appInsightsId string = appInsights.id

@description('Name of the Log Analytics Workspace')
output logAnalyticsName string = logAnalytics.name
