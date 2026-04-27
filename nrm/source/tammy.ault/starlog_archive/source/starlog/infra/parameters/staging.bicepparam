using '../main.bicep'

param environment = 'staging'
param location = 'eastus2'
param sqlAdminObjectId = '<REPLACE-with-Entra-ID-object-ID>'
param sqlAdminLoginName = '<REPLACE-with-Entra-ID-admin-login>'

// Shared App Service Plan (plan-innovation-nonprod in rg-innov-nonprod-east-us-2)
param planId = '/subscriptions/<SUBSCRIPTION-ID>/resourceGroups/rg-innov-nonprod-east-us-2/providers/Microsoft.Web/serverfarms/plan-innovation-nonprod'
