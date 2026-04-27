// ---------------------------------------------------------------------------
// App Service (Node 20 on Windows, shared plan)
// ---------------------------------------------------------------------------

@description('Base name used for the App Service.')
param name string

@description('Azure region for the resources.')
param location string

@description('Resource tags.')
param tags object

@description('Resource ID of the shared App Service Plan.')
param planId string

@description('Entra ID (Azure AD) client application ID for EasyAuth.')
param entraClientId string

// -- App Settings (wired from MySQL outputs or overridden) ------------------

@description('MySQL server FQDN.')
param mysqlHost string

@description('MySQL database name.')
param mysqlDatabase string

@description('MySQL login user.')
param mysqlUser string

@secure()
@description('MySQL login password.')
param mysqlPassword string

// ---------------------------------------------------------------------------
// App Service
// ---------------------------------------------------------------------------

resource app 'Microsoft.Web/sites@2023-12-01' = {
  name: name
  location: location
  tags: tags
  identity: {
    type: 'SystemAssigned'
  }
  properties: {
    serverFarmId: planId
    httpsOnly: true
    siteConfig: {
      healthCheckPath: '/api/health'
      appSettings: [
        { name: 'MYSQL_HOST', value: mysqlHost }
        { name: 'MYSQL_DATABASE', value: mysqlDatabase }
        { name: 'MYSQL_USER', value: mysqlUser }
        { name: 'MYSQL_PASSWORD', value: mysqlPassword }
        { name: 'MYSQL_SSL', value: 'true' }
        { name: 'NODE_ENV', value: 'production' }
        { name: 'WEBSITE_NODE_DEFAULT_VERSION', value: '~20' }
      ]
    }
  }
}

// ---------------------------------------------------------------------------
// EasyAuth — Entra ID (v2)
// ---------------------------------------------------------------------------

resource authSettings 'Microsoft.Web/sites/config@2023-12-01' = {
  parent: app
  name: 'authsettingsV2'
  properties: {
    globalValidation: {
      requireAuthentication: true
      unauthenticatedClientAction: 'RedirectToLoginPage'
    }
    identityProviders: {
      azureActiveDirectory: {
        enabled: true
        registration: {
          clientId: entraClientId
          openIdIssuer: '${environment().authentication.loginEndpoint}common/v2.0'
        }
        validation: {
          defaultAuthorizationPolicy: {
            allowedPrincipals: {}
          }
        }
      }
    }
    login: {
      tokenStore: {
        enabled: true
      }
    }
  }
}

// ---------------------------------------------------------------------------
// Outputs
// ---------------------------------------------------------------------------

@description('Default hostname of the App Service.')
output defaultHostname string = app.properties.defaultHostName

@description('Resource ID of the App Service.')
output id string = app.id

@description('Principal ID of the system-assigned managed identity.')
output principalId string = app.identity.principalId
