// monitoring.bicep — Log Analytics Workspace + Application Insights
// Provides telemetry backing store for the .NET App Service backend.
// Application Insights is workspace-based (connected to Log Analytics) per current best practice.
// Outputs: connection string and instrumentation key consumed by appservice.bicep via main.bicep.

@description('Base application name used in resource naming.')
param appName string

@description('Target environment name (dev or prod).')
param environmentName string

@description('Azure region for these resources.')
param location string

// ── Log Analytics Workspace ───────────────────────────────────────────────────
// Backing store for Application Insights telemetry and structured log ingestion (SC2).

resource logAnalytics 'Microsoft.OperationalInsights/workspaces@2023-09-01' = {
  name: 'log-${appName}-${environmentName}'
  location: location
  tags: {
    environment: environmentName
    project: appName
    owner: 'platform-engineer'
  }
  properties: {
    sku: {
      name: 'PerGB2018'
    }
    retentionInDays: 30
    publicNetworkAccessForIngestion: 'Enabled'
    publicNetworkAccessForQuery: 'Enabled'
  }
}

// ── Application Insights ──────────────────────────────────────────────────────
// Workspace-based Application Insights instance — collects request telemetry,
// errors, and structured logs from the .NET App Service backend (SC2).

resource appInsights 'microsoft.insights/components@2020-02-02' = {
  name: 'appi-${appName}-${environmentName}'
  location: location
  kind: 'web'
  tags: {
    environment: environmentName
    project: appName
    owner: 'platform-engineer'
  }
  properties: {
    Application_Type: 'web'
    WorkspaceResourceId: logAnalytics.id
    DisableLocalAuth: false
  }
}

// ── Outputs ───────────────────────────────────────────────────────────────────

@description('Application Insights connection string — passed to App Service as an app setting.')
output appInsightsConnectionString string = appInsights.properties.ConnectionString

@description('Application Insights instrumentation key — retained for legacy SDK compatibility.')
output appInsightsInstrumentationKey string = appInsights.properties.InstrumentationKey
