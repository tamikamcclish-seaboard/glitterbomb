param location string
param projectName string
param environment string

@secure()
param adminPasswordHash string

@secure()
param sessionSecret string

var planName = 'asp-${projectName}-${environment}'
var appName  = 'app-${projectName}-${environment}'

resource appServicePlan 'Microsoft.Web/serverfarms@2023-01-01' = {
  name: planName
  location: location
  sku: {
    name: 'F1'
    tier: 'Free'
  }
  kind: 'linux'
  properties: {
    reserved: true
  }
  tags: {
    environment: environment
    project: projectName
    owner: 'hat-committee'
  }
}

resource appService 'Microsoft.Web/sites@2023-01-01' = {
  name: appName
  location: location
  kind: 'app,linux'
  properties: {
    serverFarmId: appServicePlan.id
    httpsOnly: true
    siteConfig: {
      linuxFxVersion: 'NODE|20-lts'
      alwaysOn: false
      appSettings: [
        { name: 'ADMIN_PASSWORD_HASH', value: adminPasswordHash }
        { name: 'SESSION_SECRET', value: sessionSecret }
        // FRONTEND_URL is set after SWA is deployed (second pass)
        { name: 'FRONTEND_URL', value: '' }
        { name: 'PORT', value: '8080' }
        { name: 'NODE_ENV', value: 'production' }
        { name: 'SQLITE_PATH', value: '/home/data/hat-voting.db' }
        { name: 'WEBSITE_NODE_DEFAULT_VERSION', value: '~20' }
      ]
      cors: {
        allowedOrigins: []
        supportCredentials: false
      }
      // F01 — Prevent x-ms-client-principal header forgery via direct App Service access.
      // The App Service URL must not be reachable from arbitrary external clients; only
      // Azure Static Web Apps (which proxies auth-enriched requests) and Azure Front Door
      // are permitted. All other direct inbound traffic is denied.
      ipSecurityRestrictions: [
        {
          action: 'Allow'
          tag: 'ServiceTag'
          ipAddress: 'AzureStaticWebApps'
          priority: 100
          name: 'AllowSWA'
          description: 'Allow inbound from Azure Static Web Apps'
        }
        {
          action: 'Allow'
          tag: 'ServiceTag'
          ipAddress: 'AzureFrontDoor.Backend'
          priority: 110
          name: 'AllowAFD'
          description: 'Allow inbound from Azure Front Door'
        }
        {
          action: 'Deny'
          ipAddress: 'Any'
          priority: 2147483647
          name: 'DenyAll'
          description: 'Deny all other direct inbound access'
        }
      ]
      ipSecurityRestrictionsDefaultAction: 'Deny'
    }
  }
  tags: {
    environment: environment
    project: projectName
    owner: 'hat-committee'
  }
}

output appServiceUrl string = 'https://${appService.properties.defaultHostName}'
output appServiceResourceId string = appService.id
output appServiceName string = appName
