// Module: monitoring.bicep
// Provisions Log Analytics Workspace + Application Insights

@description('Azure region for all resources')
param location string

@description('Base name for resource naming')
param baseName string

@description('Tags to apply to all resources')
param tags object

// --- Log Analytics Workspace ---
resource logAnalytics 'Microsoft.OperationalInsights/workspaces@2023-09-01' = {
  name: 'law-${baseName}'
  location: location
  tags: tags
  properties: {
    sku: {
      name: 'PerGB2018'
    }
    retentionInDays: 90
  }
}

// --- Application Insights ---
resource appInsights 'Microsoft.Insights/components@2020-02-02' = {
  name: 'ai-${baseName}'
  location: location
  kind: 'web'
  tags: tags
  properties: {
    Application_Type: 'web'
    WorkspaceResourceId: logAnalytics.id
    RetentionInDays: 90
  }
}

// --- Outputs ---
@description('Log Analytics Workspace resource ID')
output logAnalyticsId string = logAnalytics.id

@description('Log Analytics Workspace name')
output logAnalyticsName string = logAnalytics.name

@description('Application Insights resource ID')
output appInsightsId string = appInsights.id

@description('Application Insights instrumentation key')
output appInsightsInstrumentationKey string = appInsights.properties.InstrumentationKey

@description('Application Insights connection string')
output appInsightsConnectionString string = appInsights.properties.ConnectionString
