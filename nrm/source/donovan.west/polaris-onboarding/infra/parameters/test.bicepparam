using '../main.bicep'

param environmentName = 'test'
param location = 'eastus2'
param appName = 'polaris-onboarding'

// Shared App Service Plan (plan-innovation-nonprod in rg-innov-nonprod-east-us-2)
param planId = '/subscriptions/b900cc26-9186-4337-8eee-39790209cde4/resourceGroups/rg-innov-nonprod-east-us-2/providers/Microsoft.Web/serverfarms/plan-innovation-nonprod'

// Runtime
param nodeEnv = 'production'
param dbEngine = 'mysql'
param logLevel = 'info'

// Email
param smtpHost = 'relay.sbdentapps.com'
param emailFrom = 'polaris-onboarding@seaboardfoods.com'
param helpdeskEmail = 'ServiceDesk@seaboardfoods.com'
param fallbackEmail = 'donovan.west@seaboardfoods.com'

// Shared Innovation SWA (stapp-innovation-test)
// Frontend is deployed to: https://orange-grass-071f7ea0f.4.azurestaticapps.net/polaris-onboarding/
param frontendUrl = 'https://orange-grass-071f7ea0f.4.azurestaticapps.net'
