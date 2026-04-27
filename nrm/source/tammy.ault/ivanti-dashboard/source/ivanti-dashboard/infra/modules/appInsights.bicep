// ──────────────────────────────────────────────────────────────
// Module: Application Insights + Log Analytics Workspace
// Monitoring and diagnostics for Azure Functions
// ──────────────────────────────────────────────────────────────

param namePrefix string
param environment string
param location string
param tags object = {}

var appInsightsName = 'ai-${namePrefix}-${environment}'
var logAnalyticsName = 'log-${namePrefix}-${environment}'

resource logAnalyticsWorkspace 'Microsoft.OperationalInsights/workspaces@2023-09-01' = {
  name: logAnalyticsName
  location: location
  tags: tags
  properties: {
    sku: {
      name: 'PerGB2018'
    }
    retentionInDays: 30
  }
}

resource appInsights 'Microsoft.Insights/components@2020-02-02' = {
  name: appInsightsName
  location: location
  tags: tags
  kind: 'web'
  properties: {
    Application_Type: 'web'
    WorkspaceResourceId: logAnalyticsWorkspace.id
  }
}

output connectionString string = appInsights.properties.ConnectionString
output instrumentationKey string = appInsights.properties.InstrumentationKey
output id string = appInsights.id
