// modules/insights.bicep
// Log Analytics Workspace + Application Insights

@description('Environment name (dev or prod)')
param env string

@description('Azure region for all resources')
param location string

@description('Tags to apply to all resources')
param tags object = {}

// ── Log Analytics Workspace ──────────────────────────────────────────
resource logAnalytics 'Microsoft.OperationalInsights/workspaces@2023-09-01' = {
  name: 'log-guymon-visitor-${env}'
  location: location
  tags: tags
  properties: {
    sku: {
      name: 'PerGB2018'
    }
    retentionInDays: 30
  }
}

// ── Application Insights ─────────────────────────────────────────────
resource appInsights 'Microsoft.Insights/components@2020-02-02' = {
  name: 'appi-guymon-visitor-${env}'
  location: location
  kind: 'web'
  tags: tags
  properties: {
    Application_Type: 'web'
    WorkspaceResourceId: logAnalytics.id
    RetentionInDays: 90
  }
}

// ── Outputs ──────────────────────────────────────────────────────────
@description('Application Insights connection string')
output appInsightsConnectionString string = appInsights.properties.ConnectionString

@description('Application Insights instrumentation key')
output appInsightsInstrumentationKey string = appInsights.properties.InstrumentationKey

@description('Log Analytics Workspace resource ID')
output logAnalyticsWorkspaceId string = logAnalytics.id

@description('Application Insights resource ID')
output appInsightsId string = appInsights.id
