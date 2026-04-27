using '../main.bicep'

param environmentName = 'prod'
param location = 'eastus'
param tags = {
  environment: 'prod'
  project: 'project-issue-tracker'
  owner: 'platform-engineer'
  costCenter: 'IT-PMO'
}
param sqlAdminLogin = 'pit-sql-admin'
// TODO: Set sqlAdminObjectId to the Object ID of the Entra user or group that will be the SQL Entra admin
param sqlAdminObjectId = ''
// TODO: Set azureClientId to the Application (client) ID of the SWA Entra app registration
param azureClientId = ''
// TODO: Set azureClientSecret to the client secret of the SWA Entra app registration
param azureClientSecret = ''
// TODO: After first deploy, set corsOrigin to the SWA default hostname (e.g. 'https://swa-pit-prod.azurestaticapps.net')
// On initial provision, leave as '' — CORS will be updated on second apply
param corsOrigin = ''

param appServicePlanSku = 'P1v3'
param sqlDatabaseSku = 'GP_Gen5_2'
param zoneRedundant = true
param shortTermBackupRetentionDays = 35
param storageSku = 'Standard_GRS'
param blobSoftDeleteRetentionDays = 30
param softDeleteRetentionInDays = 90
param enablePurgeProtection = true
param gpt4oCapacity = 40
param retentionInDays = 90
param aspnetcoreEnvironment = 'Production'
