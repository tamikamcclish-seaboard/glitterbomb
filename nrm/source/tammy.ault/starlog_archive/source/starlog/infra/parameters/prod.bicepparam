using '../main.bicep'

param environment = 'prod'
param location = 'centralus'
param sqlAdminObjectId = '<REPLACE-with-Entra-ID-object-ID>'
param sqlAdminLoginName = '<REPLACE-with-Entra-ID-admin-login>'

// Shared App Service Plan (plan-innovation-prod in rg-innov-prod-east-us-2)
param planId = '/subscriptions/<SUBSCRIPTION-ID>/resourceGroups/rg-innov-prod-east-us-2/providers/Microsoft.Web/serverfarms/plan-innovation-prod'
