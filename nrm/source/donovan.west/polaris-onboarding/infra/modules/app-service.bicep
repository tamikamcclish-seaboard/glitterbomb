@description('Base application name (e.g. polaris-onboarding).')
param appName string

@description('Environment name (dev, test, prod).')
param environmentName string

@description('Azure region for all resources.')
param location string

@description('Resource ID of the shared App Service Plan.')
param planId string

@description('App settings to inject as environment variables (array of { name, value } pairs).')
param appSettings array = []

@description('Path that App Service health checks will probe.')
param healthCheckPath string = '/health'

@description('Enable MySQL in-app (local MySQL server on the App Service instance).')
param localMySqlEnabled bool = false

@description('Resource tags to apply to all resources.')
param tags object = {}

// ── Names ──────────────────────────────────────────────────────────────────
// uniqueString suffix ensures the App Service hostname (*.azurewebsites.net) is globally unique
var appServiceName = 'app-${appName}-${environmentName}-${take(uniqueString(resourceGroup().id), 6)}'

// ── App Service ────────────────────────────────────────────────────────────
resource appService 'Microsoft.Web/sites@2023-01-01' = {
  name: appServiceName
  location: location
  tags: tags
  kind: 'app'
  properties: {
    serverFarmId: planId
    httpsOnly: true
    siteConfig: {
      alwaysOn: true
      healthCheckPath: healthCheckPath
      localMySqlEnabled: localMySqlEnabled
      appSettings: appSettings
      http20Enabled: true
      minTlsVersion: '1.2'
      ftpsState: 'Disabled'
    }
  }
}

// ── Outputs ────────────────────────────────────────────────────────────────
output appServiceName string = appService.name
output appServiceUrl string = 'https://${appService.properties.defaultHostName}'
output appServiceDefaultHostname string = appService.properties.defaultHostName
output appServiceResourceId string = appService.id
