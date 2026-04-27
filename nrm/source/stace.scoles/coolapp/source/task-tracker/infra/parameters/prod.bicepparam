using '../main.bicep'

param environmentName = 'prod'
param mysqlAdminLogin = 'tasktracker_admin'
// param mysqlAdminPassword = '<SUPPLY AT DEPLOY TIME — do not commit secrets>'
param entraClientId = '<YOUR-ENTRA-APP-CLIENT-ID>'

// Shared App Service Plan (plan-innovation-prod in rg-innov-prod-east-us-2)
param planId = '/subscriptions/<SUBSCRIPTION-ID>/resourceGroups/rg-innov-prod-east-us-2/providers/Microsoft.Web/serverfarms/plan-innovation-prod'
