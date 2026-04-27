using '../main.bicep'

param environmentName = 'prod'
param location = 'centralus'
param appName = 'polaris-onboarding'

// Shared App Service Plan (plan-innovation-prod in rg-innov-prod-east-us-2)
param planId = '/subscriptions/b900cc26-9186-4337-8eee-39790209cde4/resourceGroups/rg-innov-prod-east-us-2/providers/Microsoft.Web/serverfarms/plan-innovation-prod'

// Runtime
param nodeEnv = 'production'
param dbEngine = 'mysql'
param logLevel = 'warn'

// Email
param smtpHost = 'relay.sbdentapps.com'
param emailFrom = 'polaris-onboarding@seaboardfoods.com'
param helpdeskEmail = 'ServiceDesk@seaboardfoods.com'
param fallbackEmail = 'donovan.west@seaboardfoods.com'

// Shared Innovation SWA (stapp-innovation-prod)
// Frontend is deployed to: https://thankful-river-0b7294a0f.1.azurestaticapps.net/polaris-onboarding/
param frontendUrl = 'https://thankful-river-0b7294a0f.1.azurestaticapps.net'
