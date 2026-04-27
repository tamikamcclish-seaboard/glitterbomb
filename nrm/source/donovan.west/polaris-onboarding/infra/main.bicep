targetScope = 'resourceGroup'

@description('Environment name (dev, test, prod).')
param environmentName string

@description('Azure region for all resources. Defaults to the resource group location.')
param location string = resourceGroup().location

@description('Base application name used to build all resource names.')
param appName string

// ── App settings ───────────────────────────────────────────────────────────

@description('Node.js runtime environment (production | development).')
param nodeEnv string = 'production'

@description('Database engine (mysql | sqlite). Azure App Service with MySQL in-app uses mysql.')
param dbEngine string = 'mysql'

@description('Pino log level (error | warn | info | debug).')
param logLevel string = 'info'

@description('SMTP relay hostname for outbound email.')
param smtpHost string

@description('From address for all outbound email.')
param emailFrom string

@description('Helpdesk distribution email for ticket notifications.')
param helpdeskEmail string

@description('Fallback email address when primary routing fails.')
param fallbackEmail string

@description('Public URL of the shared Innovation SWA frontend (used by the API for CORS and email links).')
param frontendUrl string

@description('Resource ID of the shared App Service Plan.')
param planId string

// ── Tags ───────────────────────────────────────────────────────────────────
var tags = {
  environment: environmentName
  project: appName
  managedBy: 'bicep'
}

// ── App Service (API backend) ──────────────────────────────────────────────
// The frontend is deployed to the shared Innovation SWA (stapp-innovation-{env})
// via the deploy/{env}/ folder — NOT as a separate SWA.
// The App Service is linked to the shared SWA as a backend after deployment.
module appServiceModule './modules/app-service.bicep' = {
  name: 'deploy-app-service'
  params: {
    appName: appName
    environmentName: environmentName
    location: location
    planId: planId
    healthCheckPath: '/api/v1/health'
    localMySqlEnabled: true
    tags: tags
    appSettings: [
      { name: 'NODE_ENV', value: nodeEnv }
      { name: 'DB_ENGINE', value: dbEngine }
      { name: 'LOG_LEVEL', value: logLevel }
      { name: 'SMTP_HOST', value: smtpHost }
      { name: 'EMAIL_FROM', value: emailFrom }
      { name: 'HELPDESK_EMAIL', value: helpdeskEmail }
      { name: 'FALLBACK_EMAIL', value: fallbackEmail }
      { name: 'FRONTEND_URL', value: frontendUrl }
      { name: 'WEBSITE_NODE_DEFAULT_VERSION', value: '20.20.0' }
    ]
  }
}

// ── Outputs ────────────────────────────────────────────────────────────────
output appServiceUrl string = appServiceModule.outputs.appServiceUrl
output appServiceName string = appServiceModule.outputs.appServiceName
output appServiceResourceId string = appServiceModule.outputs.appServiceResourceId
